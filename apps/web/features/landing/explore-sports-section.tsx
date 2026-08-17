import SportsCarousel from "@/features/landing/sports-carousel";

export function ExploreSportsSection() {
  return (
    <section id="explore-sports" className="w-full scroll-mt-24 bg-background">
      <h2 className="font-heading text-center text-3xl font-bold tracking-wide text-foreground sm:text-4xl md:text-5xl">
        Explore Sports
      </h2>
      <SportsCarousel />
    </section>
  );
}
