"use client";

import { ArrowRight, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useDeleteAction } from "@/hooks/use-save-action";
import { deleteSport } from "@/lib/api/venue-profile";
import { Button } from "@/components/ui/button";
import { SectionCard } from "@/features/dashboard/section-card";
import { SportIconBadge } from "@/components/sport-icon-badge";
import { VenueSportFormDialog } from "@/features/venue/facilities/venue-sport-form-dialog";
import type { Sport, VenueSport } from "@/lib/api/types";

export function VenueSportsSection({
  sports,
  sportOptions,
}: {
  sports: VenueSport[];
  /** The platform's active sport catalog, for the add/edit form's picker. */
  sportOptions: Sport[];
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<VenueSport | null>(null);
  const [formKey, setFormKey] = useState(0);
  const { deletingId, remove } = useDeleteAction("Remove this sport and all its facilities?");

  return (
    <SectionCard
      title="Sports Supported"
      actions={
        <Button
          variant="secondary"
          size="icon-sm"
          className="shadow-md"
          aria-label="Add sport"
          onClick={() => {
            setEditing(null);
            setFormKey((key) => key + 1);
            setOpen(true);
          }}
        >
          <Plus />
        </Button>
      }
    >
      {sports.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Add the sports your venue supports, with a rent and individual facilities for each.
        </p>
      ) : (
        <ul className="space-y-4">
          {sports.map((sport) => (
            <li key={sport.id} className="group flex items-start gap-3">
              <SportIconBadge slug={sport.sport.slug} className="mt-0.5" />

              <div className="flex-1 space-y-0.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-semibold text-foreground">{sport.sport.name}</div>
                  <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Edit sport"
                      onClick={() => {
                        setEditing(sport);
                        setFormKey((key) => key + 1);
                        setOpen(true);
                      }}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Delete sport"
                      disabled={deletingId === sport.id}
                      onClick={() => remove(sport.id, () => deleteSport(sport.id))}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  {sport.rentPerHour != null ? `₹${sport.rentPerHour}/hr` : "Rent not set"}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {sports.length > 0 && (
        <Link
          href="/dashboard/facilities"
          className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
        >
          Manage facilities, hours &amp; issues
          <ArrowRight className="size-3.5" />
        </Link>
      )}

      <VenueSportFormDialog
        key={formKey}
        open={open}
        onOpenChange={setOpen}
        editing={editing}
        sportOptions={sportOptions}
      />
    </SectionCard>
  );
}
