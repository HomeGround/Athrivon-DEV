import CarouselStacked from "@/components/landing/sports-carousel";

export function ExploreSportsSection() {
  return (
    <section id="explore-sports" className="w-full scroll-mt-24 bg-background">
      <h2 className="text-center text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl">
        Explore Sports
      </h2>
      <CarouselStacked />
    </section>
  );
}
