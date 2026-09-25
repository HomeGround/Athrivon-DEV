import { Suspense } from "react";
import { CoachProfile } from "@/features/coaches/coach-profile";

export default function CoachProfilePage() {
  return (
    <Suspense>
      <CoachProfile />
    </Suspense>
  );
}
