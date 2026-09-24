import { Activity, Heart, TrendingUp } from "lucide-react";
import { WhyUsDetailPage } from "@/features/landing/why-us-detail";

export function AthletesPage() {
  return (
    <WhyUsDetailPage
      eyebrow="For Athletes"
      title="Train. Track. Improve. Achieve."
      subtitle="A complete sports journey, closer to home."
      intro={
        <p>
          Every athlete starts somewhere — a first class, a first match, a first
          personal best. Athrivon is built to support the whole journey, whether
          you&apos;re just discovering a sport or working toward a competitive
          career.
        </p>
      }
      sections={[
        {
          icon: TrendingUp,
          title: "From First Steps to Professional Dreams",
          body: (
            <p>
              Train with a structured, progressive curriculum instead of
              disconnected sessions. As you improve, Athrivon supports the wider
              requirements of your journey too.
            </p>
          ),
          checklist: [
            "Structured and progressive coaching programs",
            "Skill and performance development",
            "Competition and tournament support",
            "Transportation assistance for tournaments and events",
            "Nutritional guidance for aspiring athletes",
            "Guidance as you move toward professional pathways",
          ],
        },
        {
          icon: Activity,
          title: "Track Every Step of Your Progress",
          body: (
            <p>
              Detailed analytics and milestone tracking turn every session into
              visible progress, so you always know where you stand and what
              comes next.
            </p>
          ),
        },
        {
          icon: Heart,
          title: "Sport for Every Reason",
          body: (
            <p>
              Not every athlete is chasing a pro career, and that&apos;s
              perfectly fine — Athrivon is just as much for players who want to
              learn, stay active, and enjoy being part of a team.
            </p>
          ),
          checklist: [
            "Discipline",
            "Confidence",
            "Teamwork",
            "Resilience",
            "Physical fitness",
            "Sportsmanship",
          ],
        },
      ]}
      ctaHeading="Ready to start training?"
      ctaHref="/sign-up?role=athlete"
      ctaLabel="Join as an Athlete"
    />
  );
}
