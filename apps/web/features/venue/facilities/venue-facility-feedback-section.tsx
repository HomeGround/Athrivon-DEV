import { Star } from "lucide-react";
import { SectionCard } from "@/features/dashboard/section-card";
import type { VenueFeedback } from "@/lib/api/types";

/** Read-only ratings/reviews left by platform users — there's no submission flow here since feedback comes from coaches/athletes viewing the venue elsewhere. */
export function VenueFacilityFeedbackSection({ feedback }: { feedback: VenueFeedback[] }) {
  const average =
    feedback.length > 0
      ? (feedback.reduce((sum, item) => sum + item.rating, 0) / feedback.length).toFixed(1)
      : null;

  return (
    <SectionCard
      title="Facility Feedback"
      subtitle={average ? `${average} average · ${feedback.length} review${feedback.length === 1 ? "" : "s"}` : undefined}
    >
      {feedback.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No feedback yet. Reviews left by coaches and athletes will show up here.
        </p>
      ) : (
        <ul className="space-y-4">
          {feedback.map((item) => (
            <li key={item.id} className="space-y-1 border-b border-border pb-4 last:border-0 last:pb-0">
              <div className="flex items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star
                    key={index}
                    className={`size-3.5 ${
                      index < item.rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30"
                    }`}
                  />
                ))}
              </div>
              {item.comment && <p className="text-sm text-foreground">{item.comment}</p>}
              <p className="text-xs text-muted-foreground">{new Date(item.createdAt).toLocaleDateString()}</p>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
