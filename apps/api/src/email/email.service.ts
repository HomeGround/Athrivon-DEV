import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import nodemailer, { type Transporter } from "nodemailer";

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
}

/**
 * Thin SMTP wrapper, provider-agnostic on purpose — whatever SMTP relay the
 * client points this at (Gmail, Zoho, SendGrid/Postmark's SMTP endpoint,
 * etc.) via env vars just works, with no vendor SDK to swap out later.
 *
 * With no SMTP_* vars set (e.g. local dev with nothing configured yet),
 * this logs instead of throwing — a misconfigured mailer must never break
 * the feature that's sending the email, only the email itself.
 */
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly transporter: Transporter | null;
  private readonly fromAddress: string;
  readonly teamNotificationAddress: string;

  constructor(config: ConfigService) {
    const host = config.get<string>("SMTP_HOST");
    const port = config.get<string>("SMTP_PORT");
    const user = config.get<string>("SMTP_USER");
    const password = config.get<string>("SMTP_PASSWORD");

    // `||`, not `??` — docker-compose passes an unset var through as an
    // empty string rather than omitting it, which `??` would not catch.
    this.fromAddress =
      config.get<string>("EMAIL_FROM") || "no-reply@athrivon.com";
    this.teamNotificationAddress =
      config.get<string>("ENQUIRY_NOTIFICATION_EMAIL") || this.fromAddress;

    if (host && port && user && password) {
      this.transporter = nodemailer.createTransport({
        host,
        port: Number(port),
        secure: Number(port) === 465,
        auth: { user, pass: password },
      });
    } else {
      this.transporter = null;
      this.logger.warn(
        "SMTP not configured (SMTP_HOST/PORT/USER/PASSWORD) — emails will be logged instead of sent.",
      );
    }
  }

  async send(options: SendEmailOptions): Promise<void> {
    if (!this.transporter) {
      this.logger.log(
        `[email not sent — SMTP not configured] to=${options.to} subject="${options.subject}"`,
      );
      return;
    }

    await this.transporter.sendMail({
      from: this.fromAddress,
      to: options.to,
      subject: options.subject,
      html: options.html,
    });
    this.logger.log(`Email sent to=${options.to} subject="${options.subject}"`);
  }
}
