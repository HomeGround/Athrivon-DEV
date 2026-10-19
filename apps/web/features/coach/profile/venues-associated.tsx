"use client";

import { SectionCard } from "@/features/dashboard/section-card";

// No backend endpoint or DB table exists for coach-venue associations yet
// (CoachVenue is admin-linked, not surfaced to the coach's own profile) —
// this always renders empty until that's built.
export function VenuesAssociated() {
  return (
    <SectionCard
      title="Venues Associated"
      className="lg:min-h-0 lg:flex-1"
      contentClassName="flex flex-col lg:min-h-0 lg:flex-1"
    >
      <p className="text-sm text-muted-foreground">No venues associated yet.</p>
    </SectionCard>
  );
}
