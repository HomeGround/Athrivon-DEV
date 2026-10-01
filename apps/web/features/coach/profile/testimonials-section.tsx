import { TestimonialsMarquee } from "@/features/coach/profile/testimonials-marquee";
import { SectionCard } from "@/features/dashboard/section-card";
import type { CoachFeedback } from "@/lib/api/types";

export function TestimonialsSection({ feedback }: { feedback: CoachFeedback[] }) {
  return (
    <SectionCard title="Testimonials" subtitle="What athletes are saying">
      {feedback.length === 0 ? (
        <p className="text-sm text-muted-foreground">No reviews yet.</p>
      ) : (
        <TestimonialsMarquee
          testimonials={feedback.map((row) => ({
            id: row.id,
            name: row.athleteProfile.fullName,
            rating: row.overallRating,
            comment: row.comment,
            createdAt: row.createdAt,
          }))}
        />
      )}
    </SectionCard>
  );
}
