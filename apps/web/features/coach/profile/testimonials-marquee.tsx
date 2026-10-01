import { Star } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { CardContent } from "@/components/ui/card";
import { LiquidCard } from "@/components/ui/liquid-glass-card";
import { Marquee } from "@/components/ui/marquee";
import type { PublicCoachTestimonial } from "@/lib/api/types";
import { getInitials } from "@/lib/utils";

function formatRelativeDate(date: string) {
  const days = Math.floor((Date.now() - new Date(date).getTime()) / 86_400_000);
  if (days < 1) return "Today";
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} month${months === 1 ? "" : "s"} ago`;
  const years = Math.floor(months / 12);
  return `${years} year${years === 1 ? "" : "s"} ago`;
}

// Adapted from the shadcn "marquee-card" registry snippet: swapped the
// hardcoded testimonials array + hotlinked avatar photo for real props and
// this app's own initials-avatar pattern (Avatar/AvatarFallback), and
// dropped the fixed bright-yellow star fill in favor of the theme's
// primary color to match the rest of the dark UI. Shared between the
// authenticated coach dashboard and the public coach profile — both pass
// the same minimal PublicCoachTestimonial shape (the dashboard maps its
// richer CoachFeedback rows down to it) so this one visual design renders
// identically in both places.
export function TestimonialsMarquee({ testimonials }: { testimonials: PublicCoachTestimonial[] }) {
  return (
    <Marquee pauseOnHover>
      {testimonials.map((testimonial) => (
        <LiquidCard key={testimonial.id} className="mx-1 h-full w-80 rounded-3xl">
          <CardContent className="p-6 py-0">
            <div className="mb-4 flex items-center space-x-3">
              <Avatar className="size-10">
                <AvatarFallback>{getInitials(testimonial.name)}</AvatarFallback>
              </Avatar>
              <div>
                <h4 className="font-semibold">{testimonial.name}</h4>
                <p className="text-sm text-muted-foreground">
                  {formatRelativeDate(testimonial.createdAt)}
                </p>
              </div>
            </div>
            {testimonial.comment && (
              <p className="mb-3 text-sm text-foreground/90">&ldquo;{testimonial.comment}&rdquo;</p>
            )}
            <div className="flex space-x-1">
              {Array.from({ length: Math.round(testimonial.rating) }).map((_, index) => (
                <Star key={index} className="h-4 w-4 fill-amber-400 text-amber-400" />
              ))}
            </div>
          </CardContent>
        </LiquidCard>
      ))}
    </Marquee>
  );
}
