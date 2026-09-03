import { Suspense } from "react";
import { CoachDirectory } from "@/features/coaches/coach-directory";

export default function CoachesPage() {
  return (
    <Suspense>
      <CoachDirectory />
    </Suspense>
  );
}
