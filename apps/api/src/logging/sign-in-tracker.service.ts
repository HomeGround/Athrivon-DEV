import { Injectable } from "@nestjs/common";
import type { AuthResult } from "../auth/auth.service";
import { PrismaService } from "../prisma/prisma.service";
import { AuthEventService } from "./auth-event.service";

const MAX_REMEMBERED = 5000;

/**
 * Supabase signs people in directly from the apps, so the API never sees the
 * sign-in itself — but every sign-in starts a new session id. The first
 * request that arrives with an unseen session id is recorded as a "login"
 * (with whether 2FA was completed). Failed sign-ins happen inside Supabase
 * and are not visible here.
 */
@Injectable()
export class SignInTracker {
  private readonly seenSessions = new Set<string>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly events: AuthEventService,
  ) {}

  async seen(result: AuthResult): Promise<void> {
    const sessionId = result.sessionId;
    if (!sessionId || this.seenSessions.has(sessionId)) return;

    this.seenSessions.add(sessionId);
    if (this.seenSessions.size > MAX_REMEMBERED) {
      // Sets iterate in insertion order, so this drops the oldest.
      const oldest = this.seenSessions.values().next().value;
      if (oldest) this.seenSessions.delete(oldest);
    }

    // After a restart the set is empty — don't record the same session twice.
    const existing = await this.prisma.authEvent.findFirst({
      where: { source: "api", sourceRef: sessionId, event: "login" },
      select: { id: true },
    });
    if (existing) return;

    await this.events.record({
      event: "login",
      userId: result.user.id,
      email: result.user.email,
      sourceRef: sessionId,
      details: {
        role: result.user.role,
        mfaCompleted: result.aal === "aal2",
      },
    });
  }
}
