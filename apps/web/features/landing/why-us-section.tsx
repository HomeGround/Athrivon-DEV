import { MapPin, Users, Activity } from "lucide-react";
import { GlowCard } from "@/components/ui/glow-card";

const reasons = [
  {
    title: "Personalized Venues",
    description:
      "Experience structured sports training at locations that work best for you — reducing commute times and making training more accessible.",
    icon: MapPin,
    glowColor: "blue" as const,
  },
  {
    title: "Expert Coaches",
    description:
      "Train with certified professionals. Get personalized feedback and specialized coaching.",
    icon: Users,
    glowColor: "purple" as const,
  },
  {
    title: "Track Progress",
    description:
      "Monitor your performance. Detailed analytics and milestone tracking for your journey.",
    icon: Activity,
    glowColor: "green" as const,
  },
];

export function WhyUsSection() {
  return (
    <section
      id="why-us"
      className="w-full scroll-mt-24 bg-background px-6"
    >
      <h2 className="font-heading text-center text-3xl font-bold tracking-wide text-foreground sm:text-4xl md:text-5xl">
        Why Us
      </h2>
      <div className="mt-12 flex w-full flex-wrap items-center justify-center gap-10 xl:gap-14">
        {reasons.map((reason) => (
          <GlowCard
            key={reason.title}
            glowColor={reason.glowColor}
            className="xl:w-80 2xl:w-[22rem]"
          >
            <div className="row-start-1 row-span-2 flex h-full flex-col items-center gap-4 px-4 pt-8 text-center">
              <reason.icon className="h-10 w-10 text-foreground" />
              <h3 className="text-xl font-semibold text-foreground">
                {reason.title}
              </h3>
              <p className="text-base text-muted-foreground md:text-lg">
                {reason.description}
              </p>
            </div>
          </GlowCard>
        ))}
      </div>
    </section>
  );
}
