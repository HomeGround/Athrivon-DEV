"use client";

import { createContext, useContext } from "react";
import type { AdminMe } from "@/lib/admin/types";

const AdminContext = createContext<AdminMe | null>(null);

export const AdminProvider = AdminContext.Provider;

/** The signed-in, 2FA-verified admin. Only usable below <AdminGuard>. */
export function useAdmin(): AdminMe {
  const me = useContext(AdminContext);
  if (!me) throw new Error("useAdmin must be used inside <AdminGuard>");
  return me;
}
