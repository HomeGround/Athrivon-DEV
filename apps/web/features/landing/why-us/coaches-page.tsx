import { Award } from "lucide-react";
import { WhyUsDetailPage } from "@/features/landing/why-us-detail";
import { CoachOnboardingSteps } from "@/features/landing/why-us/coach-onboarding-steps";

export function CoachesPage() {
  return (
    <WhyUsDetailPage
      eyebrow="For Coaches"
      title="Coach. Develop. Inspire."
      subtitle="Build a coaching career on your own terms."
      intro={
        <>
          <p>
            Great coaches are at the heart of athlete development. Athrivon gives
            freelance coaches a platform to build a real coaching career — on
            their own terms.
          </p>
          <video
            controls
            playsInline
            className="aspect-video w-full rounded-2xl bg-black"
            src="/videos/why-athrivon-coach.mp4"
          />
        </>
      }
      sections={[
        {
          icon: Award,
          title: "Coach on Your Terms",
          body: <p>Flexibility isn&apos;t an afterthought — it&apos;s the point.</p>,
          checklist: [
            "Where you coach",
            "When you coach",
            "Which athletes you work with",
            "How you build your coaching practice",
            "Delivering structured development programs",
          ],
        },
      ]}
      extra={<CoachOnboardingSteps />}
      ctaHeading="Ready to build your roster?"
      ctaHref="/sign-up?role=coach"
      ctaLabel="Join as a Coach"
    />
  );
}
