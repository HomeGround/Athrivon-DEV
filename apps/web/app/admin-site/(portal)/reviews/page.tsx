import type { Metadata } from "next";
import { ReviewsPage } from "@/features/admin/placeholders/reviews-page";

export const metadata: Metadata = { title: "Reviews" };

export default function AdminReviewsPageRoute() {
  return <ReviewsPage />;
}
