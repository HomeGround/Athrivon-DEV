"use client";

import { Building2 } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { demoVenues } from "@/mocks/venues";
import { SectionCard } from "@/features/dashboard/section-card";

export function VenuesNearYou() {
  return (
    <SectionCard
      title="Venues Near You"
      subtitle="Suggested for you"
      className="lg:min-h-0 lg:flex-1"
      contentClassName="flex flex-col lg:min-h-0 lg:flex-1"
    >
      <ul className="max-h-[26rem] divide-y divide-border overflow-y-auto overscroll-contain pr-1 lg:max-h-none lg:min-h-0 lg:flex-1">
        {demoVenues.map((venue) => (
          <li key={venue.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
            <Avatar className="size-11">
              <AvatarFallback className="rounded-full bg-primary/10 text-primary">
                <Building2 className="size-5" />
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 space-y-1">
              <p className="text-sm font-semibold text-foreground">{venue.name}</p>
              <p className="text-xs text-muted-foreground">
                {venue.location} · {venue.distanceKm} km away
              </p>
              <p className="text-xs text-muted-foreground">{venue.facilities.join(", ")}</p>
            </div>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
