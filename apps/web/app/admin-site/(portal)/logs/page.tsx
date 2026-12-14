import type { Metadata } from "next";
import { LogsPage } from "@/features/admin/logs/logs-page";

export const metadata: Metadata = { title: "Logs" };

export default function AdminLogsPageRoute() {
  return <LogsPage />;
}
