import type { Metadata } from "next";
import { CoachesPage } from "@/features/admin/placeholders/coaches-page";

export const metadata: Metadata = { title: "Coaches" };

export default function AdminCoachesPageRoute() {
  return <CoachesPage />;
}
