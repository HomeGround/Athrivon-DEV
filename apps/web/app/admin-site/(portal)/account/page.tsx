import type { Metadata } from "next";
import { AccountPage } from "@/features/admin/account-page";

export const metadata: Metadata = { title: "Account" };

export default function AdminAccountPageRoute() {
  return <AccountPage />;
}
