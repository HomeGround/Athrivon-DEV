import { Award, MapPin, Users } from "lucide-react";
import { WhyUsDetailPage } from "@/features/landing/why-us-detail";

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
        {
          icon: MapPin,
          title: "Venues Close to Your Athletes",
          body: (
            <p>
              Coach at gated communities, residential courts, schools, and
              standalone facilities near where your athletes already live —
              less travel for everyone, more time actually coaching.
            </p>
          ),
        },
        {
          icon: Users,
          title: "Real Feedback, Real Development",
          body: (
            <p>
              Deliver personalized feedback and specialized coaching backed by
              structured programs, and become part of the sporting community
              you coach in.
            </p>
          ),
        },
      ]}
      ctaHeading="Ready to build your roster?"
      ctaHref="/sign-up?role=coach"
      ctaLabel="Join as a Coach"
    />
  );
}
