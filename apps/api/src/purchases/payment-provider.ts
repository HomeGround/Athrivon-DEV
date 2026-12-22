import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export interface CreatedOrder {
  providerOrderId: string;
  /** Public key id the mobile/web checkout SDK needs. */
  keyId: string | null;
}

export type WebhookEvent =
  | {
      type: "paid";
      providerOrderId: string;
      providerPaymentId: string;
      method: string | null;
    }
  | {
      type: "failed";
      providerOrderId: string;
      providerPaymentId: string | null;
      reason: string | null;
    };

export interface PaymentProvider {
  readonly name: string;
  createOrder(input: {
    amountMinor: number;
    currency: string;
    receipt: string;
    notes: Record<string, string>;
  }): Promise<CreatedOrder>;
  /** The signature the app gets back from the checkout SDK. */
  verifyCheckoutSignature(
    orderId: string,
    paymentId: string,
    signature: string,
  ): boolean;
  verifyWebhookSignature(
    rawBody: Buffer,
    signature: string | undefined,
  ): boolean;
  parseWebhook(body: unknown): WebhookEvent | null;
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function hmacHex(secret: string, data: string | Buffer): string {
  return createHmac("sha256", secret).update(data).digest("hex");
}

// ---------------------------------------------------------------------------
// Razorpay
// ---------------------------------------------------------------------------
class RazorpayProvider implements PaymentProvider {
  readonly name = "razorpay";
  constructor(
    private readonly keyId: string,
    private readonly keySecret: string,
    private readonly webhookSecret: string | undefined,
  ) {}

  async createOrder(input: {
    amountMinor: number;
    currency: string;
    receipt: string;
    notes: Record<string, string>;
  }): Promise<CreatedOrder> {
    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${Buffer.from(`${this.keyId}:${this.keySecret}`).toString("base64")}`,
      },
      body: JSON.stringify({
        amount: input.amountMinor,
        currency: input.currency,
        receipt: input.receipt.slice(0, 40),
        notes: input.notes,
      }),
    });
    if (!response.ok) {
      new Logger("Razorpay").error(
        `Order creation failed: ${response.status} ${(await response.text()).slice(0, 300)}`,
      );
      throw new ServiceUnavailableException(
        "Could not start the payment. Please try again.",
      );
    }
    const order = (await response.json()) as { id: string };
    return { providerOrderId: order.id, keyId: this.keyId };
  }

  verifyCheckoutSignature(
    orderId: string,
    paymentId: string,
    signature: string,
  ): boolean {
    return safeEqual(
      hmacHex(this.keySecret, `${orderId}|${paymentId}`),
      signature,
    );
  }

  verifyWebhookSignature(rawBody: Buffer, signature: string | undefined) {
    if (!this.webhookSecret || !signature) return false;
    return safeEqual(hmacHex(this.webhookSecret, rawBody), signature);
  }

  parseWebhook(body: unknown): WebhookEvent | null {
    const event = body as {
      event?: string;
      payload?: {
        payment?: {
          entity?: {
            id?: string;
            order_id?: string;
            method?: string;
            error_description?: string;
          };
        };
      };
    };
    const payment = event?.payload?.payment?.entity;
    if (!payment?.id || !payment.order_id) return null;
    if (event.event === "payment.captured" || event.event === "order.paid") {
      return {
        type: "paid",
        providerOrderId: payment.order_id,
        providerPaymentId: payment.id,
        method: payment.method ?? null,
      };
    }
    if (event.event === "payment.failed") {
      return {
        type: "failed",
        providerOrderId: payment.order_id,
        providerPaymentId: payment.id,
        reason: payment.error_description ?? null,
      };
    }
    return null;
  }
}

// ---------------------------------------------------------------------------
// Mock — local development only (PAYMENT_PROVIDER=mock). No money moves.
// ---------------------------------------------------------------------------
class MockProvider implements PaymentProvider {
  readonly name = "mock";
  static readonly SIGNATURE = "mock_signature_ok";

  createOrder(): Promise<CreatedOrder> {
    return Promise.resolve({
      providerOrderId: `mock_order_${randomBytes(8).toString("hex")}`,
      keyId: "mock",
    });
  }
  verifyCheckoutSignature(_o: string, _p: string, signature: string) {
    return signature === MockProvider.SIGNATURE;
  }
  verifyWebhookSignature() {
    return false;
  }
  parseWebhook(): WebhookEvent | null {
    return null;
  }
}

/**
 * Picks the payment gateway from the environment, on each call so a restart
 * isn't needed in tests. Razorpay needs RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET
 * (and RAZORPAY_WEBHOOK_SECRET for the webhook). PAYMENT_PROVIDER=mock is for
 * local development only.
 */
@Injectable()
export class PaymentProviderFactory {
  constructor(private readonly config: ConfigService) {}

  get(): PaymentProvider {
    const choice = this.config.get<string>("PAYMENT_PROVIDER");
    if (choice === "mock") return new MockProvider();

    const keyId = this.config.get<string>("RAZORPAY_KEY_ID");
    const keySecret = this.config.get<string>("RAZORPAY_KEY_SECRET");
    if (!keyId || !keySecret) {
      throw new ServiceUnavailableException("Payments are not set up yet");
    }
    return new RazorpayProvider(
      keyId,
      keySecret,
      this.config.get<string>("RAZORPAY_WEBHOOK_SECRET") || undefined,
    );
  }
}
