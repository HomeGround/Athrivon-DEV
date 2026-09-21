import { TestimonialsMarquee } from "@/features/coach/profile/testimonials-marquee";
import { demoTestimonials } from "@/mocks/testimonials";
import { SectionCard } from "@/features/dashboard/section-card";

export function TestimonialsSection() {
  return (
    <SectionCard title="Testimonials" subtitle="What athletes are saying">
      <TestimonialsMarquee testimonials={demoTestimonials} />
    </SectionCard>
  );
}
