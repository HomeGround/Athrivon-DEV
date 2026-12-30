import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Prisma } from "@prisma/client";
import { requireBookingVenue } from "../common/booking-venue";
import { EmailService } from "../email/email.service";
import {
  backingStageId,
  liveInclude,
  requireLive,
  sellableValues,
} from "../programs/live-program";
import { PrismaService } from "../prisma/prisma.service";
import { StorageService } from "../storage/storage.service";
import type { UserWithProfiles } from "../users/users.service";
import {
  LIVE_SESSION_STATUSES,
  PAYMENT_WINDOW_MINUTES_DEFAULT,
} from "./constants";
import type { ConfirmPaymentDto, CreatePurchaseDto } from "./dto/purchases.dto";
import { PaymentProviderFactory } from "./payment-provider";
import { enrollmentReceiptEmail } from "./purchase-emails.templates";
import { PromoService } from "./promo.service";

function conflict(code: string, message: string, extra: object = {}) {
  return new ConflictException({ statusCode: 409, code, message, ...extra });
}

function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

@Injectable()
export class PurchasesService {
  private readonly logger = new Logger(PurchasesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly promos: PromoService,
    private readonly providers: PaymentProviderFactory,
    private readonly email: EmailService,
    private readonly storage: StorageService,
  ) {}

  private get paymentWindowMs(): number {
    const minutes = Number(
      this.config.get<string>("PURCHASE_PAYMENT_WINDOW_MINUTES") ||
        PAYMENT_WINDOW_MINUTES_DEFAULT,
    );
    return (Number.isFinite(minutes) && minutes > 0 ? minutes : 30) * 60_000;
  }

  // ======================================================================
  // Start a purchase
  // ======================================================================

  async create(user: UserWithProfiles, dto: CreatePurchaseDto) {
    if (user.role !== "ATHLETE") {
      throw new ForbiddenException("Athlete account required");
    }
    const athlete = user.athleteProfiles.find(
      (profile) => profile.id === dto.athleteProfileId,
    );
    if (!athlete) throw new NotFoundException("Athlete not found");

    const live = await requireLive(this.prisma, dto.coachProgramId);
    const values = sellableValues(live);
    if (!values) throw new NotFoundException("Program not found");
    const stageId = await backingStageId(this.prisma, live.programId);
    await requireBookingVenue(this.prisma, {
      communityId: athlete.communityId,
      coachProfileId: live.coachProfileId,
      sportId: live.program.sportId,
    });

    const tuple = {
      athleteProfileId: athlete.id,
      programId: live.programId,
      coachProfileId: live.coachProfileId,
    };
    const now = new Date();

    // A purchase nobody paid for in time no longer blocks a new one.
    await this.prisma.programPurchase.updateMany({
      where: {
        ...tuple,
        status: "PENDING_PAYMENT",
        expiresAt: { lt: now },
      },
      data: {
        status: "CANCELLED",
        cancelledAt: now,
        cancelReason: "payment_expired",
      },
    });

    let purchase = await this.prisma.programPurchase.findFirst({
      where: { ...tuple, status: { in: ["PENDING_PAYMENT", "ACTIVE"] } },
    });
    if (purchase?.status === "ACTIVE") {
      throw conflict(
        "ALREADY_ENROLLED",
        "This athlete is already enrolled in this program with this coach",
        { purchaseId: purchase.id },
      );
    }

    if (!purchase) {
      try {
        purchase = await this.prisma.programPurchase.create({
          data: {
            ...tuple,
            purchasedByUserId: user.id,
            status: "PENDING_PAYMENT",
            priceMinor: values.priceMinor,
            listPriceMinor: values.priceMinor,
            discountMinor: 0,
            currency: values.currency,
            totalWeeks: values.durationWeeks,
            totalSessions: values.totalSessions,
            currentCurriculumId: stageId,
            expiresAt: new Date(now.getTime() + this.paymentWindowMs),
          },
        });
      } catch (error) {
        // Two taps at once: the second one gets the first one's purchase.
        if (!isUniqueViolation(error)) throw error;
        purchase = await this.prisma.programPurchase.findFirstOrThrow({
          where: { ...tuple, status: { in: ["PENDING_PAYMENT", "ACTIVE"] } },
        });
      }
    } else if (purchase.purchasedByUserId !== user.id) {
      throw new ForbiddenException("This purchase belongs to someone else");
    } else {
      // Picking it up again: follow today's price and restart the clock.
      await this.prisma.programPurchase.update({
        where: { id: purchase.id },
        data: {
          expiresAt: new Date(now.getTime() + this.paymentWindowMs),
          ...(purchase.listPriceMinor !== values.priceMinor
            ? {
                listPriceMinor: values.priceMinor,
                priceMinor: values.priceMinor,
                discountMinor: 0,
                promoCodeId: null,
                totalWeeks: values.durationWeeks,
                totalSessions: values.totalSessions,
              }
            : {}),
        },
      });
    }

    if (dto.promoCode) {
      await this.applyPromo(user, purchase.id, dto.promoCode);
    }
    return this.present(user, purchase.id);
  }

  // ======================================================================
  // Promo
  // ======================================================================

  async applyPromo(user: UserWithProfiles, purchaseId: string, code: string) {
    const purchase = await this.requirePending(user, purchaseId);
    const list = purchase.listPriceMinor ?? purchase.priceMinor;
    const { promo, discountMinor } = await this.promos.evaluate(
      this.prisma,
      code,
      {
        userId: user.id,
        programId: purchase.programId,
        sportId: purchase.program.sportId,
        listPriceMinor: list,
        purchaseId: purchase.id,
      },
    );
    await this.prisma.programPurchase.update({
      where: { id: purchase.id },
      data: {
        promoCodeId: promo.id,
        discountMinor,
        priceMinor: list - discountMinor,
        listPriceMinor: list,
      },
    });
    return this.present(user, purchaseId);
  }

  async removePromo(user: UserWithProfiles, purchaseId: string) {
    const purchase = await this.requirePending(user, purchaseId);
    const list = purchase.listPriceMinor ?? purchase.priceMinor;
    await this.prisma.programPurchase.update({
      where: { id: purchase.id },
      data: { promoCodeId: null, discountMinor: 0, priceMinor: list },
    });
    return this.present(user, purchaseId);
  }

  // ======================================================================
  // Pay
  // ======================================================================

  /** Opens a payment with the gateway for the amount now due. */
  async pay(user: UserWithProfiles, purchaseId: string) {
    let purchase = await this.requirePending(user, purchaseId);

    // A code can run out between applying it and paying.
    if (purchase.promoCodeId && purchase.promoCode) {
      try {
        await this.promos.evaluate(this.prisma, purchase.promoCode.code, {
          userId: user.id,
          programId: purchase.programId,
          sportId: purchase.program.sportId,
          listPriceMinor: purchase.listPriceMinor ?? purchase.priceMinor,
          purchaseId: purchase.id,
        });
      } catch {
        await this.removePromo(user, purchaseId);
        throw conflict(
          "PROMO_NO_LONGER_VALID",
          "The promo code is no longer valid. The price has been updated.",
        );
      }
      purchase = await this.requirePending(user, purchaseId);
    }

    // Fully covered by a code: nothing to charge.
    if (purchase.priceMinor === 0) {
      await this.prisma.runInTransaction((tx) =>
        this.activate(tx, purchase.id),
      );
      void this.sendReceipt(purchase.id, null);
      return { free: true, purchase: await this.present(user, purchaseId) };
    }

    // Checked again here: the venue or the coach's areas may have changed.
    const athlete = await this.prisma.athleteProfile.findUniqueOrThrow({
      where: { id: purchase.athleteProfileId },
      select: { communityId: true },
    });
    await requireBookingVenue(this.prisma, {
      communityId: athlete.communityId,
      coachProfileId: purchase.coachProfileId,
      sportId: purchase.program.sportId,
    });

    const provider = this.providers.get();
    const existing = await this.prisma.payment.findFirst({
      where: {
        purchaseId: purchase.id,
        provider: provider.name,
        status: "PENDING",
        amountMinor: purchase.priceMinor,
      },
      orderBy: { createdAt: "desc" },
    });
    let orderId = existing?.providerOrderId;
    let keyId: string | null = null;
    if (!orderId) {
      const order = await provider.createOrder({
        amountMinor: purchase.priceMinor,
        currency: purchase.currency,
        receipt: purchase.id,
        notes: { purchaseId: purchase.id },
      });
      orderId = order.providerOrderId;
      keyId = order.keyId;
      await this.prisma.payment.create({
        data: {
          purchaseId: purchase.id,
          provider: provider.name,
          providerOrderId: orderId,
          amountMinor: purchase.priceMinor,
          currency: purchase.currency,
        },
      });
    } else {
      keyId =
        provider.name === "mock"
          ? "mock"
          : (this.config.get("RAZORPAY_KEY_ID") ?? null);
    }
    return {
      free: false,
      provider: provider.name,
      keyId,
      orderId,
      amountMinor: purchase.priceMinor,
      currency: purchase.currency,
      purchaseId: purchase.id,
      expiresAt: purchase.expiresAt,
    };
  }

  /** The app reports a finished payment; we verify the gateway's signature. */
  async confirm(
    user: UserWithProfiles,
    purchaseId: string,
    dto: ConfirmPaymentDto,
  ) {
    const purchase = await this.prisma.programPurchase.findFirst({
      where: { id: purchaseId, purchasedByUserId: user.id },
      select: { id: true, status: true },
    });
    if (!purchase) throw new NotFoundException("Purchase not found");

    const payment = await this.prisma.payment.findFirst({
      where: { purchaseId, providerOrderId: dto.orderId },
    });
    if (!payment) throw new NotFoundException("Payment not found");

    const provider = this.providers.get();
    if (
      payment.provider !== provider.name ||
      !provider.verifyCheckoutSignature(
        dto.orderId,
        dto.paymentId,
        dto.signature,
      )
    ) {
      throw new BadRequestException({
        statusCode: 400,
        code: "PAYMENT_SIGNATURE_INVALID",
        message: "We couldn't verify this payment",
      });
    }
    await this.settle(provider.name, dto.orderId, dto.paymentId, null);
    return this.present(user, purchaseId);
  }

  /**
   * Marks a payment paid and enrols the athlete. Safe to call twice (the app's
   * confirmation and the gateway's webhook both arrive): only one wins.
   */
  async settle(
    providerName: string,
    providerOrderId: string,
    providerPaymentId: string,
    method: string | null,
  ): Promise<string | null> {
    const payment = await this.prisma.payment.findUnique({
      where: {
        provider_providerOrderId: {
          provider: providerName,
          providerOrderId,
        },
      },
    });
    if (!payment) return null;
    if (payment.status === "SUCCEEDED") return payment.purchaseId;

    let activated = false;
    await this.prisma.runInTransaction(async (tx) => {
      const claimed = await tx.payment.updateMany({
        where: { id: payment.id, status: { not: "SUCCEEDED" } },
        data: {
          status: "SUCCEEDED",
          providerPaymentId,
          ...(method ? { method } : {}),
          paidAt: new Date(),
          failureReason: null,
        },
      });
      if (claimed.count === 0) return;
      await this.activate(tx, payment.purchaseId);
      activated = true;
    });
    if (activated) void this.sendReceipt(payment.purchaseId, providerPaymentId);
    return payment.purchaseId;
  }

  async markFailed(
    providerName: string,
    providerOrderId: string,
    reason: string | null,
  ) {
    await this.prisma.payment.updateMany({
      where: {
        provider: providerName,
        providerOrderId,
        status: "PENDING",
      },
      data: { status: "FAILED", failureReason: reason },
    });
  }

  /** Waiting-for-payment -> active, plus the stage record that sessions hang on. */
  private async activate(tx: Prisma.TransactionClient, purchaseId: string) {
    const purchase = await tx.programPurchase.findUniqueOrThrow({
      where: { id: purchaseId },
      include: { enrollments: { select: { id: true } } },
    });
    if (purchase.status === "ACTIVE" || purchase.status === "COMPLETED") return;
    if (
      purchase.status === "CANCELLED" &&
      purchase.cancelReason !== "payment_expired"
    ) {
      throw conflict(
        "PURCHASE_CANCELLED",
        "This purchase was cancelled and can't be activated",
      );
    }

    // Money arrived after the window closed: the athlete still gets the
    // program. Make room under "one live purchase per athlete and program".
    if (purchase.status === "CANCELLED") {
      await tx.programPurchase.updateMany({
        where: {
          athleteProfileId: purchase.athleteProfileId,
          programId: purchase.programId,
          coachProfileId: purchase.coachProfileId,
          status: "PENDING_PAYMENT",
          id: { not: purchase.id },
        },
        data: {
          status: "CANCELLED",
          cancelledAt: new Date(),
          cancelReason: "superseded",
        },
      });
    }

    const stageId =
      purchase.currentCurriculumId ??
      (await backingStageId(tx, purchase.programId));
    if (!stageId) {
      throw new ConflictException("This program has no curriculum stage");
    }
    const live = await tx.coachProgram.findFirst({
      where: {
        coachProfileId: purchase.coachProfileId,
        programId: purchase.programId,
      },
      include: liveInclude,
    });
    const minutes = (live && sellableValues(live)?.sessionMinutes) || 60;

    await tx.programPurchase.update({
      where: { id: purchase.id },
      data: {
        status: "ACTIVE",
        activatedAt: new Date(),
        cancelledAt: null,
        cancelReason: null,
        expiresAt: null,
        currentCurriculumId: stageId,
      },
    });
    if (purchase.enrollments.length === 0) {
      await tx.curriculumEnrollment.create({
        data: {
          purchaseId: purchase.id,
          curriculumId: stageId,
          position: 1,
          sessionsTotal: purchase.totalSessions,
          sessionsPerWeek: Math.max(
            1,
            Math.round(
              purchase.totalSessions / Math.max(1, purchase.totalWeeks),
            ),
          ),
          sessionMinutes: minutes,
          status: "IN_PROGRESS",
        },
      });
    }
    await tx.athleteCoach.upsert({
      where: {
        athleteProfileId_coachProfileId: {
          athleteProfileId: purchase.athleteProfileId,
          coachProfileId: purchase.coachProfileId,
        },
      },
      create: {
        athleteProfileId: purchase.athleteProfileId,
        coachProfileId: purchase.coachProfileId,
      },
      update: {},
    });
  }

  private async sendReceipt(purchaseId: string, receiptRef: string | null) {
    try {
      const purchase = await this.prisma.programPurchase.findUniqueOrThrow({
        where: { id: purchaseId },
        include: {
          program: { select: { name: true } },
          athleteProfile: { select: { fullName: true } },
          purchasedByUser: { select: { email: true, fullName: true } },
          coachProfile: { select: { user: { select: { fullName: true } } } },
        },
      });
      const mail = enrollmentReceiptEmail({
        payerName: purchase.purchasedByUser.fullName,
        athleteName: purchase.athleteProfile.fullName,
        programName: purchase.program.name,
        coachName: purchase.coachProfile.user.fullName,
        totalSessions: purchase.totalSessions,
        totalWeeks: purchase.totalWeeks,
        paidMinor: purchase.priceMinor,
        discountMinor: purchase.discountMinor,
        currency: purchase.currency,
        receiptRef,
      });
      await this.email.send({ to: purchase.purchasedByUser.email, ...mail });
    } catch (error) {
      this.logger.error(
        `Receipt email failed for ${purchaseId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  // ======================================================================
  // Read
  // ======================================================================

  /** Cancels purchases nobody paid for in time. Run on a timer. */
  async expirePending(): Promise<number> {
    const result = await this.prisma.programPurchase.updateMany({
      where: { status: "PENDING_PAYMENT", expiresAt: { lt: new Date() } },
      data: {
        status: "CANCELLED",
        cancelledAt: new Date(),
        cancelReason: "payment_expired",
      },
    });
    return result.count;
  }

  async present(user: UserWithProfiles, purchaseId: string) {
    const purchase = await this.prisma.programPurchase.findFirst({
      where: { id: purchaseId, purchasedByUserId: user.id },
      include: {
        program: { include: { sport: { select: { id: true, name: true } } } },
        coachProfile: {
          select: {
            id: true,
            avatarPath: true,
            user: { select: { fullName: true } },
          },
        },
        athleteProfile: {
          select: { id: true, fullName: true, communityId: true },
        },
        promoCode: { select: { code: true } },
      },
    });
    if (!purchase) throw new NotFoundException("Purchase not found");

    const [coachProgram, grouped] = await Promise.all([
      this.prisma.coachProgram.findFirst({
        where: {
          coachProfileId: purchase.coachProfileId,
          programId: purchase.programId,
        },
        select: { id: true },
      }),
      this.prisma.trainingSession.groupBy({
        by: ["status"],
        where: { purchaseId: purchase.id },
        _count: { _all: true },
      }),
    ]);
    const count = (...statuses: string[]) =>
      grouped
        .filter((g) => statuses.includes(g.status))
        .reduce((sum, g) => sum + g._count._all, 0);
    const booked = count(...LIVE_SESSION_STATUSES);
    const left = Math.max(0, purchase.totalSessions - booked);

    return {
      id: purchase.id,
      status: purchase.status,
      expiresAt: purchase.expiresAt,
      activatedAt: purchase.activatedAt,
      program: {
        id: coachProgram?.id ?? null,
        programId: purchase.programId,
        name: purchase.program.name,
        sport: purchase.program.sport,
        tier: purchase.program.tier,
      },
      coach: {
        id: purchase.coachProfile.id,
        name: purchase.coachProfile.user.fullName,
        avatarUrl: this.storage.buildPublicUrl(
          purchase.coachProfile.avatarPath,
        ),
      },
      athlete: {
        id: purchase.athleteProfile.id,
        name: purchase.athleteProfile.fullName,
        // Sessions are booked at the venue in the athlete's community.
        hasCommunity: Boolean(purchase.athleteProfile.communityId),
      },
      price: {
        listPriceMinor: purchase.listPriceMinor ?? purchase.priceMinor,
        discountMinor: purchase.discountMinor,
        payableMinor: purchase.priceMinor,
        currency: purchase.currency,
      },
      promo: purchase.promoCode ? { code: purchase.promoCode.code } : null,
      totalWeeks: purchase.totalWeeks,
      totalSessions: purchase.totalSessions,
      sessionsBooked: booked,
      sessionsCompleted: count("COMPLETED"),
      sessionsLeftToBook: purchase.status === "ACTIVE" ? left : 0,
      nextStep:
        purchase.status === "PENDING_PAYMENT"
          ? "PAY"
          : purchase.status === "ACTIVE" && left > 0
            ? "BOOK_SESSIONS"
            : "NONE",
    };
  }

  /** The user's own pending purchase, with its program (for promo checks). */
  private async requirePending(user: UserWithProfiles, purchaseId: string) {
    const purchase = await this.prisma.programPurchase.findFirst({
      where: { id: purchaseId, purchasedByUserId: user.id },
      include: {
        program: { select: { sportId: true } },
        promoCode: { select: { code: true } },
      },
    });
    if (!purchase) throw new NotFoundException("Purchase not found");
    if (purchase.status !== "PENDING_PAYMENT") {
      throw conflict(
        "PURCHASE_NOT_PENDING",
        purchase.status === "CANCELLED"
          ? "This checkout expired. Start again."
          : "This purchase is already paid",
        { status: purchase.status },
      );
    }
    if (purchase.expiresAt && purchase.expiresAt <= new Date()) {
      throw conflict("PURCHASE_EXPIRED", "This checkout expired. Start again.");
    }
    return purchase;
  }
}
