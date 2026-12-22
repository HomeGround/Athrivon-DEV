import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma, type PromoCode } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { CreatePromoCodeDto, UpdatePromoCodeDto } from "./dto/promo.dto";

type Db = Prisma.TransactionClient | PrismaService;

export const normalizeCode = (code: string) => code.trim().toUpperCase();

function promoInvalid(message: string): BadRequestException {
  return new BadRequestException({
    statusCode: 400,
    code: "PROMO_INVALID",
    message,
  });
}

/** Statuses that use up a redemption: paid, or still inside the payment window. */
function usesRedemption(now: Date): Prisma.ProgramPurchaseWhereInput {
  return {
    OR: [
      { status: { in: ["ACTIVE", "COMPLETED"] } },
      { status: "PENDING_PAYMENT", expiresAt: { gt: now } },
    ],
  };
}

@Injectable()
export class PromoService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Checks a code against one purchase and returns the discount, or a 400
   * (code PROMO_INVALID) saying why not.
   */
  async evaluate(
    db: Db,
    rawCode: string,
    context: {
      userId: string;
      programId: string;
      sportId: string;
      listPriceMinor: number;
      /** The purchase being priced — it doesn't count against its own limits. */
      purchaseId?: string;
    },
  ): Promise<{ promo: PromoCode; discountMinor: number }> {
    const now = new Date();
    const promo = await db.promoCode.findUnique({
      where: { code: normalizeCode(rawCode) },
    });
    if (!promo || !promo.isActive) throw promoInvalid("This code isn't valid");
    if (promo.validFrom && promo.validFrom > now)
      throw promoInvalid("This code isn't active yet");
    if (promo.validUntil && promo.validUntil <= now)
      throw promoInvalid("This code has expired");
    if (promo.programId && promo.programId !== context.programId)
      throw promoInvalid("This code isn't valid for this program");
    if (promo.sportId && promo.sportId !== context.sportId)
      throw promoInvalid("This code isn't valid for this sport");
    if (
      promo.minPriceMinor != null &&
      context.listPriceMinor < promo.minPriceMinor
    )
      throw promoInvalid("This code needs a higher program price");

    const notThis = context.purchaseId
      ? { id: { not: context.purchaseId } }
      : {};
    if (promo.maxRedemptions != null) {
      const used = await db.programPurchase.count({
        where: { promoCodeId: promo.id, ...notThis, ...usesRedemption(now) },
      });
      if (used >= promo.maxRedemptions)
        throw promoInvalid("This code has reached its limit");
    }
    const usedByUser = await db.programPurchase.count({
      where: {
        promoCodeId: promo.id,
        purchasedByUserId: context.userId,
        ...notThis,
        ...usesRedemption(now),
      },
    });
    if (usedByUser >= promo.maxPerUser)
      throw promoInvalid("You've already used this code");

    let discount =
      promo.kind === "PERCENT"
        ? Math.floor((context.listPriceMinor * promo.value) / 100)
        : promo.value;
    if (promo.kind === "PERCENT" && promo.maxDiscountMinor != null) {
      discount = Math.min(discount, promo.maxDiscountMinor);
    }
    discount = Math.min(discount, context.listPriceMinor);
    return { promo, discountMinor: discount };
  }

  // ---- Admin ------------------------------------------------------------

  async list() {
    const codes = await this.prisma.promoCode.findMany({
      orderBy: { createdAt: "desc" },
    });
    const now = new Date();
    const counts = await this.prisma.programPurchase.groupBy({
      by: ["promoCodeId"],
      where: { promoCodeId: { not: null }, ...usesRedemption(now) },
      _count: { _all: true },
    });
    const byId = new Map(counts.map((c) => [c.promoCodeId, c._count._all]));
    return codes.map((code) => ({
      ...code,
      redemptions: byId.get(code.id) ?? 0,
    }));
  }

  async get(id: string) {
    const promo = await this.prisma.promoCode.findUnique({ where: { id } });
    if (!promo) throw new NotFoundException("Promo code not found");
    const redemptions = await this.prisma.programPurchase.count({
      where: { promoCodeId: id, ...usesRedemption(new Date()) },
    });
    return { ...promo, redemptions };
  }

  async create(adminUserId: string, dto: CreatePromoCodeDto) {
    if (dto.programId) {
      const level = await this.prisma.program.findFirst({
        where: { id: dto.programId, sportCurriculumId: { not: null } },
        select: { id: true },
      });
      if (!level) throw new BadRequestException("Unknown level");
    }
    if (dto.sportId) {
      const sport = await this.prisma.sport.findUnique({
        where: { id: dto.sportId },
        select: { id: true },
      });
      if (!sport) throw new BadRequestException("Unknown sport");
    }
    if (dto.kind === "PERCENT" && dto.value > 100) {
      throw new BadRequestException("A percentage can't be more than 100");
    }
    if (dto.validFrom && dto.validUntil && dto.validUntil <= dto.validFrom) {
      throw new BadRequestException("validUntil must be after validFrom");
    }
    try {
      const created = await this.prisma.promoCode.create({
        data: {
          code: normalizeCode(dto.code),
          description: dto.description || null,
          kind: dto.kind,
          value: dto.value,
          maxDiscountMinor: dto.maxDiscountMinor ?? null,
          minPriceMinor: dto.minPriceMinor ?? null,
          validFrom: dto.validFrom ?? null,
          validUntil: dto.validUntil ?? null,
          maxRedemptions: dto.maxRedemptions ?? null,
          maxPerUser: dto.maxPerUser ?? 1,
          sportId: dto.sportId ?? null,
          programId: dto.programId ?? null,
          createdByUserId: adminUserId,
        },
      });
      return this.get(created.id);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ConflictException("That code already exists");
      }
      throw error;
    }
  }

  /** The code, kind and value never change once created — make a new code instead. */
  async update(id: string, dto: UpdatePromoCodeDto) {
    const existing = await this.get(id);
    const validFrom =
      dto.validFrom === undefined ? existing.validFrom : dto.validFrom;
    const validUntil =
      dto.validUntil === undefined ? existing.validUntil : dto.validUntil;
    if (validFrom && validUntil && validUntil <= validFrom) {
      throw new BadRequestException("validUntil must be after validFrom");
    }
    await this.prisma.promoCode.update({
      where: { id },
      data: {
        description:
          dto.description === undefined ? undefined : dto.description || null,
        isActive: dto.isActive,
        validFrom: dto.validFrom,
        validUntil: dto.validUntil,
        maxRedemptions: dto.maxRedemptions,
        maxPerUser: dto.maxPerUser ?? undefined,
        minPriceMinor: dto.minPriceMinor,
        maxDiscountMinor: dto.maxDiscountMinor,
      },
    });
    return this.get(id);
  }
}
