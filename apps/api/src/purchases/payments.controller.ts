import {
  BadRequestException,
  Controller,
  Headers,
  HttpCode,
  Post,
  Req,
  type RawBodyRequest,
} from "@nestjs/common";
import type { Request } from "express";
import { PaymentProviderFactory } from "./payment-provider";
import { PurchasesService } from "./purchases.service";

/** The payment gateway calls this when a payment succeeds or fails. */
@Controller("payments")
export class PaymentsController {
  constructor(
    private readonly providers: PaymentProviderFactory,
    private readonly purchases: PurchasesService,
  ) {}

  @Post("webhook")
  @HttpCode(200)
  async webhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers("x-razorpay-signature") signature?: string,
  ) {
    const provider = this.providers.get();
    const raw = req.rawBody;
    if (!raw || !provider.verifyWebhookSignature(raw, signature)) {
      throw new BadRequestException("Invalid signature");
    }
    const event = provider.parseWebhook(req.body);
    if (!event) return { received: true };

    if (event.type === "paid") {
      await this.purchases.settle(
        provider.name,
        event.providerOrderId,
        event.providerPaymentId,
        event.method,
      );
    } else {
      await this.purchases.markFailed(
        provider.name,
        event.providerOrderId,
        event.reason,
      );
    }
    return { received: true };
  }
}
