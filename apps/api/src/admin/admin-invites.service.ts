import { createHash, randomBytes } from "node:crypto";
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { AdminInvite, User } from "@prisma/client";
import { requestContext } from "../common/request-context";
import { EmailService } from "../email/email.service";
import { AuthEventService } from "../logging/auth-event.service";
import { PrismaService } from "../prisma/prisma.service";
import { SupabaseService } from "../supabase/supabase.service";
import { adminInviteEmail } from "./admin-emails.templates";

export const INVITE_TTL_MS = 60 * 60 * 1000; // one hour

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

/** What the API shows about an invite — never the token or its hash. */
function present(
  invite: AdminInvite & { invitedBy?: Pick<User, "fullName" | "email"> | null },
) {
  const expired = invite.status === "PENDING" && invite.expiresAt <= new Date();
  return {
    id: invite.id,
    email: invite.email,
    status: invite.status,
    expired,
    expiresAt: invite.expiresAt,
    lastSentAt: invite.lastSentAt,
    sendCount: invite.sendCount,
    acceptedAt: invite.acceptedAt,
    createdAt: invite.createdAt,
    invitedBy: invite.invitedBy
      ? { fullName: invite.invitedBy.fullName, email: invite.invitedBy.email }
      : null,
  };
}

@Injectable()
export class AdminInvitesService {
  private readonly logger = new Logger(AdminInvitesService.name);
  private readonly adminWebUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
    private readonly supabase: SupabaseService,
    private readonly events: AuthEventService,
    config: ConfigService,
  ) {
    this.adminWebUrl = (
      config.get<string>("ADMIN_WEB_URL") || "https://admin.athrivon.com"
    ).replace(/\/+$/, "");
  }

  async list() {
    const invites = await this.prisma.adminInvite.findMany({
      orderBy: { createdAt: "desc" },
      include: { invitedBy: { select: { fullName: true, email: true } } },
    });
    return invites.map(present);
  }

  async create(inviter: User, email: string) {
    const existingUser = await this.prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: { id: true },
    });
    if (existingUser) {
      throw new ConflictException(
        "An account with this email already exists, so it can't be invited as an admin",
      );
    }

    const pending = await this.prisma.adminInvite.findFirst({
      where: {
        status: "PENDING",
        email: { equals: email, mode: "insensitive" },
      },
      select: { id: true },
    });
    if (pending) {
      throw new ConflictException(
        "This email already has a pending invite — send it again instead",
      );
    }

    const token = randomBytes(32).toString("base64url");
    const invite = await this.prisma.adminInvite.create({
      data: {
        email,
        tokenHash: hashToken(token),
        invitedByUserId: inviter.id,
        expiresAt: new Date(Date.now() + INVITE_TTL_MS),
      },
      include: { invitedBy: { select: { fullName: true, email: true } } },
    });

    const emailSent = await this.sendEmail(
      invite.email,
      inviter.fullName,
      token,
    );
    await this.events.record({
      event: "admin.invite.created",
      details: { inviteId: invite.id, invitedEmail: invite.email, emailSent },
    });
    return { ...present(invite), emailSent };
  }

  /** New token and a new hour on the same invite; the old link stops working. */
  async resend(inviter: User, id: string) {
    const invite = await this.prisma.adminInvite.findUnique({ where: { id } });
    if (!invite) throw new NotFoundException("Invite not found");
    if (invite.status !== "PENDING") {
      throw new BadRequestException(
        `This invite was already ${invite.status.toLowerCase()}`,
      );
    }

    const token = randomBytes(32).toString("base64url");
    const updated = await this.prisma.adminInvite.update({
      where: { id },
      data: {
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + INVITE_TTL_MS),
        lastSentAt: new Date(),
        sendCount: { increment: 1 },
        invitedByUserId: inviter.id,
      },
      include: { invitedBy: { select: { fullName: true, email: true } } },
    });

    const emailSent = await this.sendEmail(
      updated.email,
      inviter.fullName,
      token,
    );
    await this.events.record({
      event: "admin.invite.resent",
      details: { inviteId: id, invitedEmail: updated.email, emailSent },
    });
    return { ...present(updated), emailSent };
  }

  async revoke(id: string) {
    const invite = await this.prisma.adminInvite.findUnique({ where: { id } });
    if (!invite) throw new NotFoundException("Invite not found");
    if (invite.status !== "PENDING") {
      throw new BadRequestException(
        `This invite was already ${invite.status.toLowerCase()}`,
      );
    }
    const updated = await this.prisma.adminInvite.update({
      where: { id },
      data: { status: "REVOKED" },
      include: { invitedBy: { select: { fullName: true, email: true } } },
    });
    await this.events.record({
      event: "admin.invite.revoked",
      details: { inviteId: id, invitedEmail: invite.email },
    });
    return present(updated);
  }

  /** Public: lets the accept page show which email the invite is for. */
  async preview(token: string) {
    const invite = await this.findUsable(token);
    return { email: invite.email, expiresAt: invite.expiresAt };
  }

  /** Public: turns a valid invite into a real admin account. */
  async accept(input: { token: string; fullName: string; password: string }) {
    const invite = await this.findUsable(input.token);

    const existingUser = await this.prisma.user.findFirst({
      where: { email: { equals: invite.email, mode: "insensitive" } },
      select: { id: true },
    });
    if (existingUser) {
      throw new ConflictException("An account with this email already exists");
    }

    const authUser = await this.supabase.createAuthUser({
      email: invite.email,
      password: input.password,
      fullName: input.fullName,
    });

    try {
      const user = await this.prisma.runInTransaction(async (tx) => {
        const claimed = await tx.adminInvite.updateMany({
          where: { id: invite.id, status: "PENDING" },
          data: { status: "ACCEPTED", acceptedAt: new Date() },
        });
        // Someone else accepted or revoked it in the meantime.
        if (claimed.count !== 1)
          throw new ConflictException("This invite is no longer valid");

        const created = await tx.user.create({
          data: {
            supabaseId: authUser.id,
            email: invite.email,
            fullName: input.fullName,
            role: "ADMIN",
          },
        });
        await tx.adminInvite.update({
          where: { id: invite.id },
          data: { acceptedUserId: created.id },
        });
        return created;
      });

      // The request had no signed-in actor; from here it was the new admin.
      const ctx = requestContext.getStore();
      if (ctx) {
        ctx.actorUserId = user.id;
        ctx.actorEmail = user.email;
        ctx.actorRole = user.role;
      }
      await this.events.record({
        event: "admin.invite.accepted",
        userId: user.id,
        email: user.email,
        details: { inviteId: invite.id },
      });
      return { email: user.email, fullName: user.fullName };
    } catch (error) {
      // Don't leave an orphaned sign-in account behind.
      await this.supabase
        .deleteAuthUser(authUser.id)
        .catch((cleanupError: unknown) =>
          this.logger.error(
            `Could not clean up Supabase account ${authUser.id}: ${cleanupError instanceof Error ? cleanupError.message : String(cleanupError)}`,
          ),
        );
      throw error;
    }
  }

  private async findUsable(token: string): Promise<AdminInvite> {
    const invite = await this.prisma.adminInvite.findUnique({
      where: { tokenHash: hashToken(token) },
    });
    // One message for unknown, used, revoked and expired — don't reveal which.
    if (
      !invite ||
      invite.status !== "PENDING" ||
      invite.expiresAt <= new Date()
    ) {
      throw new BadRequestException(
        "This invite link is invalid or has expired. Ask an admin to send it again.",
      );
    }
    return invite;
  }

  private async sendEmail(
    to: string,
    inviterName: string,
    token: string,
  ): Promise<boolean> {
    const link = `${this.adminWebUrl}/accept-invite?token=${encodeURIComponent(token)}`;
    try {
      const { subject, html } = adminInviteEmail({
        inviterName,
        link,
        expiresInMinutes: INVITE_TTL_MS / 60000,
      });
      await this.email.send({ to, subject, html });
      return true;
    } catch (error) {
      this.logger.error(
        `Could not send admin invite to ${to}: ${error instanceof Error ? error.message : String(error)}`,
      );
      return false;
    }
  }
}
