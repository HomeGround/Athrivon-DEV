"use client";

import { AlertTriangle, Clock, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useConfirmDeleteAction } from "@/hooks/use-save-action";
import { deleteSport } from "@/lib/api/venue-profile";
import { deleteFacility } from "@/lib/api/venue-sport-facilities";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SportIconBadge } from "@/components/sport-icon-badge";
import type { AmenityCondition, Sport, VenueSport, VenueSportFacility } from "@/lib/api/types";
import { VenueFacilityAvailabilityDialog } from "./venue-facility-availability-dialog";
import { VenueFacilityFormDialog } from "./venue-facility-form-dialog";
import { VenueFacilityIssueLogDialog } from "./venue-facility-issue-log-dialog";
import { VenueSportFormDialog } from "./venue-sport-form-dialog";

const CONDITION_STYLES: Record<AmenityCondition, { label: string; className: string }> = {
  GOOD: { label: "Good", className: "bg-emerald-500/10 text-emerald-600 border-transparent dark:text-emerald-400" },
  FAIR: { label: "Fair", className: "bg-amber-500/10 text-amber-600 border-transparent dark:text-amber-400" },
  POOR: { label: "Poor", className: "bg-orange-500/10 text-orange-600 border-transparent dark:text-orange-400" },
  UNDER_MAINTENANCE: {
    label: "Under maintenance",
    className: "bg-destructive/10 text-destructive border-transparent",
  },
};

function FacilityRow({ sportId, facility }: { sportId: string; facility: VenueSportFacility }) {
  const [editOpen, setEditOpen] = useState(false);
  const [hoursOpen, setHoursOpen] = useState(false);
  const [issuesOpen, setIssuesOpen] = useState(false);
  const { deletingId, requestDelete, dialogProps } = useConfirmDeleteAction(
    "Remove this facility?",
    "This will permanently delete the facility along with its weekly hours and issue log."
  );

  const openIssueCount = facility.issues.filter((issue) => issue.status !== "RESOLVED").length;
  const condition = CONDITION_STYLES[facility.condition];

  return (
    <div className="rounded-xl border border-border p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-sm font-medium text-foreground">{facility.label}</h4>
            <Badge className={condition.className}>{condition.label}</Badge>
            {openIssueCount > 0 && (
              <Badge className="border-transparent bg-destructive/10 text-destructive">
                <AlertTriangle className="mr-1 size-3" />
                {openIssueCount} open {openIssueCount === 1 ? "issue" : "issues"}
              </Badge>
            )}
          </div>
          {facility.locationLabel && (
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="size-3.5" />
              {facility.locationLabel}
            </p>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            <Button variant="outline" size="sm" className="h-7 gap-1.5 px-2.5 text-xs" onClick={() => setHoursOpen(true)}>
              <Clock className="size-3.5" />
              Weekly hours
            </Button>
            <Button variant="outline" size="sm" className="h-7 gap-1.5 px-2.5 text-xs" onClick={() => setIssuesOpen(true)}>
              <AlertTriangle className="size-3.5" />
              Issue log
            </Button>
          </div>
        </div>

        <div className="flex shrink-0 gap-1">
          <Button variant="ghost" size="icon-sm" aria-label="Edit facility" onClick={() => setEditOpen(true)}>
            <Pencil />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Delete facility"
            disabled={deletingId === facility.id}
            onClick={() => requestDelete(facility.id, () => deleteFacility(sportId, facility.id))}
          >
            <Trash2 />
          </Button>
        </div>
      </div>

      <ConfirmDialog {...dialogProps} />
      <VenueFacilityFormDialog open={editOpen} onOpenChange={setEditOpen} sportId={sportId} editing={facility} />
      <VenueFacilityAvailabilityDialog
        open={hoursOpen}
        onOpenChange={setHoursOpen}
        sportId={sportId}
        facilityId={facility.id}
        facilityLabel={facility.label}
        availability={facility.availability}
      />
      <VenueFacilityIssueLogDialog
        open={issuesOpen}
        onOpenChange={setIssuesOpen}
        sportId={sportId}
        facilityId={facility.id}
        facilityLabel={facility.label}
        issues={facility.issues}
      />
    </div>
  );
}

/** One sport's management card — its shared rent, plus the individual facility instances (each with its own location, condition, weekly hours, and issue log). */
export function VenueSportCard({
  amenity,
  sportOptions,
}: {
  amenity: VenueSport;
  sportOptions: Sport[];
}) {
  const [editSportOpen, setEditSportOpen] = useState(false);
  const [addFacilityOpen, setAddFacilityOpen] = useState(false);
  const { deletingId, requestDelete, dialogProps } = useConfirmDeleteAction(
    "Remove this sport?",
    "This will permanently delete the sport and all of its facilities, along with their hours and issue logs."
  );

  return (
    <div className="rounded-2xl border border-border p-4">
      <div className="flex items-start gap-3">
        <SportIconBadge slug={amenity.sport.slug} size="md" className="mt-0.5" />

        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="text-sm font-semibold text-foreground">{amenity.sport.name}</h3>
          <p className="text-sm text-muted-foreground">
            {amenity.rentPerHour != null ? `₹${amenity.rentPerHour}/hr` : "Rent not set"}
            {` · ${amenity.facilities.length} ${amenity.facilities.length === 1 ? "facility" : "facilities"}`}
          </p>
        </div>

        <div className="flex shrink-0 gap-1">
          <Button variant="ghost" size="icon-sm" aria-label="Edit sport" onClick={() => setEditSportOpen(true)}>
            <Pencil />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Delete sport"
            disabled={deletingId === amenity.id}
            onClick={() => requestDelete(amenity.id, () => deleteSport(amenity.id))}
          >
            <Trash2 />
          </Button>
        </div>
      </div>

      <div className="mt-3 space-y-2 border-t border-border pt-3">
        {amenity.facilities.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No facilities added yet for {amenity.sport.name}.
          </p>
        ) : (
          amenity.facilities.map((facility) => (
            <FacilityRow key={facility.id} sportId={amenity.id} facility={facility} />
          ))
        )}

        <Button
          variant="outline"
          size="sm"
          className="h-7 gap-1.5 px-2.5 text-xs"
          onClick={() => setAddFacilityOpen(true)}
        >
          <Plus className="size-3.5" />
          Add facility
        </Button>
      </div>

      <ConfirmDialog {...dialogProps} />
      <VenueSportFormDialog
        open={editSportOpen}
        onOpenChange={setEditSportOpen}
        editing={amenity}
        sportOptions={sportOptions}
      />
      <VenueFacilityFormDialog
        key={addFacilityOpen ? "add-open" : "add-closed"}
        open={addFacilityOpen}
        onOpenChange={setAddFacilityOpen}
        sportId={amenity.id}
        editing={null}
      />
    </div>
  );
}
