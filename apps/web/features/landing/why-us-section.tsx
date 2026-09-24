import { ArrowRight, Activity, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { GlowCard } from "@/components/ui/glow-card";

const reasons = [
  {
    title: "Athletes",
    tagline: "Train. Track. Improve. Achieve.",
    // Kept in sync with the hero subtitle on /why-us/athletes.
    description: "A complete sports journey, closer to home.",
    icon: Activity,
    glowColor: "green" as const,
    href: "/why-us/athletes",
  },
  {
    title: "Coaches",
    tagline: "Coach. Develop. Inspire.",
    // Kept in sync with the hero subtitle on /why-us/coaches.
    description: "Build a coaching career on your own terms.",
    icon: Users,
    glowColor: "purple" as const,
    href: "/why-us/coaches",
  },
  {
    title: "Facilities",
    tagline: "The Right Place to Perform",
    // Kept in sync with the hero subtitle on /why-us/facilities.
    description: "Turn your space into a thriving sports destination.",
    icon: MapPin,
    glowColor: "blue" as const,
    href: "/why-us/facilities",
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
          <Link key={reason.title} href={reason.href} className="group block">
            <GlowCard
              glowColor={reason.glowColor}
              className="xl:w-80 2xl:w-[22rem]"
            >
              <div className="row-start-1 row-span-2 flex h-full flex-col items-center justify-center gap-4 px-4 pt-8 text-center">
                <reason.icon className="h-10 w-10 text-foreground" />
                <h3 className="text-xl font-semibold text-foreground">
                  {reason.title}
                </h3>
                <p className="text-sm font-semibold uppercase tracking-wide text-[#1944F1]">
                  {reason.tagline}
                </p>
                <p className="text-base text-muted-foreground md:text-lg">
                  {reason.description}
                </p>
                <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-[#1944F1] transition-transform group-hover:translate-x-1">
                  Learn more
                  <ArrowRight className="size-4" />
                </span>
              </div>
            </GlowCard>
          </Link>
        ))}
      </div>
    </section>
  );
}
