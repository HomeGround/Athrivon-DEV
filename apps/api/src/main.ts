import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { Logger, ValidationPipe } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module";
import { adminMfaRequired } from "./auth/admin-mfa";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    // The payment webhook's signature is checked against the exact bytes sent.
    rawBody: true,
  });

  // Number of reverse proxies in front of the API (e.g. 1 for one nginx/Caddy
  // hop). Needed so request logs record the real client IP. Unset = trust none.
  const trustProxy = process.env.TRUST_PROXY;
  if (trustProxy) app.set("trust proxy", Number(trustProxy));

  // Comma-separated list of browser origins allowed to call the API, e.g.
  // "https://athrivon.com,https://admin.athrivon.com". Requests with no Origin
  // header (the mobile apps, curl) are always allowed. Unset = any origin, as
  // before — set it in production.
  const origins = (process.env.CORS_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  if (origins.length > 0) {
    app.enableCors({ origin: origins });
  } else {
    app.enableCors();
    new Logger("Bootstrap").warn(
      "CORS_ORIGINS is not set — the API accepts browser requests from any origin.",
    );
  }

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  if (!adminMfaRequired()) {
    new Logger("Bootstrap").warn(
      "ADMIN_REQUIRE_MFA=false — admin routes accept password-only sign-in. Staging only: remove this before production.",
    );
  }

  app.setGlobalPrefix("api");
  app.enableShutdownHooks();

  const port = process.env.PORT ?? 3001;
  await app.listen(port);
  console.log(`athrivon API listening on http://localhost:${port}/api`);
}

bootstrap();
