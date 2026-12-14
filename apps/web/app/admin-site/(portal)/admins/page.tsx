import type { Metadata } from "next";
import { AdminsPage } from "@/features/admin/admins/admins-page";

export const metadata: Metadata = { title: "Admins" };

export default function AdminAdminsPageRoute() {
  return <AdminsPage />;
}
