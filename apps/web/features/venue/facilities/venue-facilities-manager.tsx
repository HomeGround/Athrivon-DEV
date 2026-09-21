"use client";

import { ArrowLeft, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SectionCard } from "@/features/dashboard/section-card";
import type { Sport, VenueProfile } from "@/lib/api/types";
import { VenueFacilityFeedbackSection } from "./venue-facility-feedback-section";
import { VenueSportCard } from "./venue-sport-card";
import { VenueSportFormDialog } from "./venue-sport-form-dialog";

/** Top-level page content for /dashboard/facilities — the venue's deeper sport/facility management surface (per-facility location, condition, weekly hours, issue log), plus a read-only feedback list. */
export function VenueFacilitiesManager({
  profile,
  sportOptions,
}: {
  profile: VenueProfile;
  sportOptions: Sport[];
}) {
  const [addOpen, setAddOpen] = useState(false);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 pb-16">
      <Link
        href="/dashboard/profile"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back to profile
      </Link>

      <div className="space-y-1">
        <h1 className="text-2xl font-semibold text-foreground">Manage Facilities &amp; Amenities</h1>
        <p className="text-sm text-muted-foreground">
          Set each facility&apos;s location, condition, and weekly hours, and track reported issues.
        </p>
      </div>

      <SectionCard
        title="Sports &amp; Facilities"
        actions={
          <Button
            variant="secondary"
            size="icon-sm"
            className="shadow-md"
            aria-label="Add sport"
            onClick={() => setAddOpen(true)}
          >
            <Plus />
          </Button>
        }
      >
        {profile.sportsSupported.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No sports yet. Add a sport your venue offers, then add its individual facilities to
            start tracking their location, hours, and condition.
          </p>
        ) : (
          <div className="space-y-3">
            {profile.sportsSupported.map((amenity) => (
              <VenueSportCard key={amenity.id} amenity={amenity} sportOptions={sportOptions} />
            ))}
          </div>
        )}
      </SectionCard>

      <VenueFacilityFeedbackSection feedback={profile.feedback} />

      <VenueSportFormDialog
        key={addOpen ? "add-open" : "add-closed"}
        open={addOpen}
        onOpenChange={setAddOpen}
        editing={null}
        sportOptions={sportOptions}
      />
    </div>
  );
}
