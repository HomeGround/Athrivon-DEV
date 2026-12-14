import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import type { User } from "@prisma/client";
import { AuthEventService } from "../logging/auth-event.service";
import { PrismaService } from "../prisma/prisma.service";
import { SupabaseService } from "../supabase/supabase.service";

@Injectable()
export class AdminUsersService {
  private readonly logger = new Logger(AdminUsersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly supabase: SupabaseService,
    private readonly events: AuthEventService,
  ) {}

  async list() {
    const admins = await this.prisma.user.findMany({
      where: { role: "ADMIN" },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        email: true,
        fullName: true,
        isRootAdmin: true,
        deactivatedAt: true,
        createdAt: true,
        adminInviteAccepted: {
          select: { invitedBy: { select: { fullName: true, email: true } } },
        },
      },
    });
    return admins.map(({ adminInviteAccepted, ...admin }) => ({
      ...admin,
      invitedBy: adminInviteAccepted?.invitedBy ?? null,
    }));
  }

  /**
   * "Removing" an admin deactivates them: they can no longer sign in, but the
   * account stays so logs and history keep pointing at a real person. The
   * first (root) admin can never be removed here — or by anyone through the
   * app; only the terminal command can (the database enforces it too).
   */
  async remove(actor: User, targetId: string) {
    const target = await this.prisma.user.findFirst({
      where: { id: targetId, role: "ADMIN" },
    });
    if (!target) throw new NotFoundException("Admin not found");
    if (target.isRootAdmin) {
      throw new ForbiddenException(
        "The first admin can only be removed from the terminal",
      );
    }
    if (target.id === actor.id) {
      throw new BadRequestException("You can't remove your own admin access");
    }
    if (target.deactivatedAt) {
      throw new ConflictException("This admin was already removed");
    }

    await this.prisma.user.update({
      where: { id: target.id },
      data: { deactivatedAt: new Date() },
    });
    // Best effort: our own deactivation check already blocks every request.
    await this.supabase
      .setBanned(target.supabaseId, true)
      .catch((error: unknown) =>
        this.logger.error(
          `Could not ban ${target.email} in Supabase: ${error instanceof Error ? error.message : String(error)}`,
        ),
      );
    await this.events.record({
      event: "admin.removed",
      details: { removedUserId: target.id, removedEmail: target.email },
    });
    return { id: target.id, removed: true };
  }
}
