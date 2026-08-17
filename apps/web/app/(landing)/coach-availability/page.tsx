import { Suspense } from "react";
import { CoachAvailability } from "@/features/coaches/coach-availability";

export default function CoachAvailabilityPage() {
  return (
    <Suspense>
      <CoachAvailability />
    </Suspense>
  );
}
