import { UseGuards } from "@nestjs/common";
import { SupabaseAuthGuard } from "../guards/supabase-auth.guard";

/** Applies Supabase JWT authentication to a controller or handler. */
export function SupabaseAuth() {
  return UseGuards(SupabaseAuthGuard);
}
