import { UseGuards } from "@nestjs/common";
import { OptionalAuthGuard } from "../guards/optional-auth.guard";

/** Public route that recognises a signed-in user when a valid token is sent. */
export function OptionalAuth() {
  return UseGuards(OptionalAuthGuard);
}
