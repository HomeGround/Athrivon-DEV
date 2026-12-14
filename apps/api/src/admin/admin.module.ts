import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { EmailModule } from "../email/email.module";
import { AdminInvitesService } from "./admin-invites.service";
import { AdminLogsService } from "./admin-logs.service";
import { AdminUsersService } from "./admin-users.service";
import { AdminController } from "./admin.controller";

@Module({
  imports: [AuthModule, EmailModule],
  controllers: [AdminController],
  providers: [AdminInvitesService, AdminUsersService, AdminLogsService],
})
export class AdminModule {}
