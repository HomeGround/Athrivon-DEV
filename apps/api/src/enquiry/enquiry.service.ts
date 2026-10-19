import { Injectable, Logger } from "@nestjs/common";
import { EmailService } from "../email/email.service";
import { PrismaService } from "../prisma/prisma.service";
import type { CreateProgramEnquiryDto } from "./dto/create-program-enquiry.dto";
import { submitterConfirmationEmail, teamNotificationEmail } from "./enquiry.templates";

@Injectable()
export class EnquiryService {
  private readonly logger = new Logger(EnquiryService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
  ) {}

  async create(input: CreateProgramEnquiryDto) {
    const enquiry = await this.prisma.programEnquiry.create({ data: input });

    // The enquiry is already saved — email delivery is best-effort from here
    // on, so a misconfigured/offline mailer never turns into a failed
    // request for someone who already successfully submitted their enquiry.
    const submitter = submitterConfirmationEmail(enquiry);
    const team = teamNotificationEmail(enquiry);

    const results = await Promise.allSettled([
      this.email.send({ to: enquiry.email, ...submitter }),
      this.email.send({ to: this.email.teamNotificationAddress, ...team }),
    ]);

    for (const result of results) {
      if (result.status === "rejected") {
        this.logger.error("Failed to send enquiry notification email", result.reason);
      }
    }

    return { id: enquiry.id };
  }
}
