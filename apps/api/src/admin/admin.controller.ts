import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import {
  AdminAuth,
  AdminAuthPreMfa,
} from "../auth/decorators/admin-auth.decorator";
import { adminMfaRequired } from "../auth/admin-mfa";
import type { AuthenticatedRequest } from "../auth/guards/supabase-auth.guard";
import { AdminInvitesService } from "./admin-invites.service";
import { AdminLogsService } from "./admin-logs.service";
import { AdminUsersService } from "./admin-users.service";
import {
  AcceptAdminInviteDto,
  CreateAdminInviteDto,
} from "./dto/admin-invite.dto";
import {
  AuthEventQueryDto,
  ChangeLogQueryDto,
  RequestLogQueryDto,
} from "./dto/log-query.dto";

/**
 * Everything under /api/admin. All routes need an admin signed in with an
 * authenticator-app code, except /me (needs to work before 2FA is set up) and
 * the two public invite-acceptance routes.
 */
@Controller("admin")
export class AdminController {
  constructor(
    private readonly invites: AdminInvitesService,
    private readonly admins: AdminUsersService,
    private readonly logs: AdminLogsService,
  ) {}

  // ---- Who am I / what must I do before using the admin -----------------

  @Get("me")
  @AdminAuthPreMfa()
  me(@Req() req: AuthenticatedRequest) {
    const { user, auth } = req;
    const required = adminMfaRequired();
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      isRootAdmin: user.isRootAdmin,
      mfa: {
        // true unless ADMIN_REQUIRE_MFA=false (staging only).
        required,
        enrolled: auth.hasVerifiedMfaFactor,
        verified: auth.aal === "aal2",
        // What the app should show next: "none" means go ahead.
        next: !required
          ? "none"
          : !auth.hasVerifiedMfaFactor
            ? "enroll"
            : auth.aal !== "aal2"
              ? "verify"
              : "none",
      },
    };
  }

  // ---- Invites: public (the invited person has no account yet) ----------

  /** Token travels in the query string on purpose: query strings are never logged. */
  @Get("invites/preview")
  previewInvite(@Query("token") token: string) {
    return this.invites.preview(token ?? "");
  }

  @Post("invites/accept")
  @HttpCode(201)
  acceptInvite(@Body() body: AcceptAdminInviteDto) {
    return this.invites.accept(body);
  }

  // ---- Invites: admin only ----------------------------------------------

  @Get("invites")
  @AdminAuth()
  listInvites() {
    return this.invites.list();
  }

  @Post("invites")
  @AdminAuth()
  createInvite(
    @Req() req: AuthenticatedRequest,
    @Body() body: CreateAdminInviteDto,
  ) {
    return this.invites.create(req.user, body.email);
  }

  @Post("invites/:id/resend")
  @AdminAuth()
  @HttpCode(200)
  resendInvite(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.invites.resend(req.user, id);
  }

  @Delete("invites/:id")
  @AdminAuth()
  revokeInvite(@Param("id") id: string) {
    return this.invites.revoke(id);
  }

  // ---- Admins -----------------------------------------------------------

  @Get("admins")
  @AdminAuth()
  listAdmins() {
    return this.admins.list();
  }

  @Delete("admins/:id")
  @AdminAuth()
  removeAdmin(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.admins.remove(req.user, id);
  }

  // ---- Platform logs (read-only) ----------------------------------------

  /** Every API call: who, from where, which route, status, how long. */
  @Get("logs/requests")
  @AdminAuth()
  requestLogs(@Query() query: RequestLogQueryDto) {
    return this.logs.requests(query);
  }

  /** Every row changed in any table: old/new values, linked to the request. */
  @Get("logs/changes")
  @AdminAuth()
  changeLogs(@Query() query: ChangeLogQueryDto) {
    return this.logs.changes(query);
  }

  /** Sign-ins, 2FA, invites, denied admin access. */
  @Get("logs/auth")
  @AdminAuth()
  authLogs(@Query() query: AuthEventQueryDto) {
    return this.logs.authEvents(query);
  }

  /** One request plus every database change it caused. */
  @Get("logs/requests/:requestId")
  @AdminAuth()
  requestWithChanges(@Param("requestId") requestId: string) {
    return this.logs.request(requestId);
  }
}
