import { Hero } from "@/components/landing/hero";
import { HowItWorksSection } from "@/components/landing/how-it-works-section";
import { WhyUsSection } from "@/components/landing/why-us-section";
import { ExploreSportsSection } from "@/components/landing/explore-sports-section";
import { CTASection } from "@/components/landing/cta-section";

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
