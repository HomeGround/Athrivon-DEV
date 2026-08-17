"use client";

import { ArrowLeft, CalendarCheck, Clock, MapPin, Star, Users } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { getFacilitiesForCoach, type CoachFacility } from "@/mocks/coach-facilities";
import { demoCoachListings } from "@/mocks/coaches";
import { cn } from "@/lib/utils";
import { badgeStyle } from "./coach-badge";

export function CoachAvailability() {
  const searchParams = useSearchParams();
  const coachId = searchParams.get("coachId");
  const coach = demoCoachListings.find((entry) => entry.id === coachId);

  if (!coach) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 pb-20 pt-28 text-center xl:max-w-[1320px]">
        <p className="text-lg font-semibold text-foreground">Coach not found</p>
        <p className="mt-1 text-sm text-muted-foreground">
          This coach may no longer be listed.
        </p>
        <Link
          href="/coaches"
          className={buttonVariants({ variant: "outline", className: "mt-6 gap-2" })}
        >
          <ArrowLeft className="size-4" />
          Back to coaches
        </Link>
      </div>
    );
  }

  const facilities = getFacilitiesForCoach(coach);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 pb-20 pt-28 xl:max-w-[1320px]">
      <div className="animate-fade-in-up space-y-4">
        <Link
          href="/coaches"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to coaches
        </Link>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#1944F1]">
            Availability
          </p>
          <h1 className="font-heading text-4xl font-bold tracking-wide text-foreground sm:text-5xl">
            {coach.name}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", badgeStyle)}>
              {coach.sport}
            </span>
            <span className="flex items-center gap-1 font-semibold text-foreground">
              <Star className="size-3.5 fill-amber-400 text-amber-400" />
              {coach.rating.toFixed(1)}
              <span className="font-normal text-muted-foreground">({coach.reviewCount})</span>
            </span>
            <span className="flex items-center gap-1">
              <MapPin className="size-3.5" />
              {coach.city}
            </span>
          </div>
        </div>

        <p className="max-w-xl text-sm text-muted-foreground sm:text-base">
          Facilities where this coach trains, with open spots across the week. Pick a venue to
          book a session.
        </p>
      </div>

      <div className="animate-fade-in-up space-y-4 [animation-delay:100ms]">
        <p className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{facilities.length}</span> facilit
          {facilities.length === 1 ? "y" : "ies"} serving this coach
        </p>

        <div className="space-y-5">
          {facilities.map((facility) => (
            <FacilityCard key={facility.id} facility={facility} />
          ))}
        </div>
      </div>
    </div>
  );
}

function FacilityCard({ facility }: { facility: CoachFacility }) {
  return (
    <div className="flex flex-col overflow-hidden rounded-3xl bg-card ring-1 ring-foreground/10 sm:flex-row">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={facility.bannerUrl}
        alt=""
        className="h-40 w-full object-cover sm:h-auto sm:w-48"
      />
      <div className="flex-1 space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-heading text-lg font-semibold text-foreground">
              {facility.name}
            </h2>
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="size-3.5" />
              {facility.city}
            </p>
          </div>
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-400 ring-1 ring-emerald-500/30">
            {facility.openSpots} spots left
          </span>
        </div>

        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Users className="size-3.5" />
          {facility.openSpots}/{facility.totalSpots} open
          <span aria-hidden>·</span>
          <span className="font-semibold text-foreground">₹{facility.pricePerSession}</span> /
          session
        </p>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {facility.slots.map((slot) => (
            <div
              key={slot.id}
              className="flex items-center justify-between rounded-xl bg-background/60 px-3 py-2 ring-1 ring-foreground/10"
            >
              <div>
                <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <Clock className="size-3.5 text-[#1944F1]" />
                  {slot.time}
                </p>
                <p className="pl-5 text-xs text-muted-foreground">{slot.days}</p>
              </div>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs font-semibold ring-1",
                  slot.spotsLeft === null
                    ? "bg-destructive/15 text-destructive ring-destructive/30"
                    : "bg-emerald-500/15 text-emerald-400 ring-emerald-500/30"
                )}
              >
                {slot.spotsLeft === null ? "Full" : `${slot.spotsLeft} left`}
              </span>
            </div>
          ))}
        </div>

        <Link
          href="/download"
          className={buttonVariants({ className: "w-full justify-center gap-2 rounded-xl" })}
        >
          <CalendarCheck className="size-4" />
          Book a session
        </Link>
      </div>
    </div>
  );
}
