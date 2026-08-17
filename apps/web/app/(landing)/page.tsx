import { Hero } from "@/features/landing/hero";
import { HowItWorksSection } from "@/features/landing/how-it-works-section";
import { WhyUsSection } from "@/features/landing/why-us-section";
import { ExploreSportsSection } from "@/features/landing/explore-sports-section";
import { CTASection } from "@/features/landing/cta-section";

export default function Home() {
  return (
    <div className="flex flex-col space-y-20 md:space-y-28">
      <Hero />
      <HowItWorksSection />
      <WhyUsSection />
      <ExploreSportsSection />
      <CTASection />
    </div>
  );
}
