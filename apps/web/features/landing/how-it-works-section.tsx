"use client";

import { Activity, MapPin, Trophy, Users, Zap } from "lucide-react";
import HowItWorksTimeline, { type Step } from "@/features/landing/how-it-works-timeline";

const steps: Step[] = [
  {
    title: "Discover",
    description:
      "Explore the sport you love, decide your level of commitment, and let us design your ideal program.",
    colorTheme: "orange",
    icon: MapPin,
  },
  {
    title: "Connect",
    description: "Book your sessions at locations that work best for you.",
    colorTheme: "blue",
    icon: Users,
  },
  {
    title: "Train",
    description:
      "Master Every Level with Expert Coaching and Defined Progression.",
    colorTheme: "purple",
    icon: Activity,
  },
  {
    title: "Track",
    description: "Monitor your progress and unlock achievements.",
    colorTheme: "orange",
    icon: Zap,
  },
  {
    title: "Excel",
    description:
      "Elevate your game with end-to-end performance and competition support.",
    colorTheme: "blue",
    icon: Trophy,
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="w-full scroll-mt-24 bg-background text-foreground"
    >
      <div className="mx-auto max-w-2xl px-8 text-center">
        <h2 className="font-heading text-3xl font-bold tracking-wide sm:text-4xl md:text-5xl">
          How Athrivon Works
        </h2>
        <p className="mt-4 text-muted-foreground">
          A seamless path from discovery to excellence.
        </p>
      </div>
      <HowItWorksTimeline features={steps} />
    </section>
  );
}
