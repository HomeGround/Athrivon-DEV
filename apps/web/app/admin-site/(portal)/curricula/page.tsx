import type { Metadata } from "next";
import { CurriculaPage } from "@/features/admin/placeholders/curricula-page";

export const metadata: Metadata = { title: "Curricula" };

export default function AdminCurriculaPageRoute() {
  return <CurriculaPage />;
}
