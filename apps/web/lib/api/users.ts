"use client";

import { apiFetch } from "./client";
import type { CurrentUser } from "./types";

export function updateMobile(mobile: string | null) {
  return apiFetch<CurrentUser>("/api/users/mobile", { method: "PATCH", body: JSON.stringify({ mobile }) });
}
