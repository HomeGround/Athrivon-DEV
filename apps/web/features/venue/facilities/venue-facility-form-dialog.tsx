"use client";

import { useState, type FormEvent } from "react";
import { useSaveAction } from "@/hooks/use-save-action";
import { addFacility, updateFacility, type FacilityInput } from "@/lib/api/venue-sport-facilities";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AmenityCondition, VenueSportFacility } from "@/lib/api/types";

const CONDITION_OPTIONS: { value: AmenityCondition; label: string }[] = [
  { value: "GOOD", label: "Good" },
  { value: "FAIR", label: "Fair" },
  { value: "POOR", label: "Poor" },
  { value: "UNDER_MAINTENANCE", label: "Under maintenance" },
];

/** Add/edit dialog for one facility instance under a sport (a court, a lane, a table, ...) — its name, location, and condition. */
export function VenueFacilityFormDialog({
  open,
  onOpenChange,
  sportId,
  editing,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sportId: string;
  editing: VenueSportFacility | null;
}) {
  const [label, setLabel] = useState(editing?.label ?? "");
  const [locationLabel, setLocationLabel] = useState(editing?.locationLabel ?? "");
  const [condition, setCondition] = useState<AmenityCondition>(editing?.condition ?? "GOOD");
  const { saving, error, save } = useSaveAction(() => onOpenChange(false));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const input: FacilityInput = {
      label: label.trim(),
      locationLabel: locationLabel.trim() || null,
      condition,
    };

    void save(() =>
      editing ? updateFacility(sportId, editing.id, input) : addFacility(sportId, input)
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Edit facility" : "Add facility"}</DialogTitle>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="facility-label">Facility name</Label>
            <Input
              id="facility-label"
              placeholder="e.g. Court 1, Lane 2, Table 1"
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="facility-location">Location within venue (optional)</Label>
            <Input
              id="facility-location"
              placeholder="e.g. 2nd Floor, near entrance"
              value={locationLabel}
              onChange={(event) => setLocationLabel(event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Condition</Label>
            <Select
              value={condition}
              onValueChange={(value) => setCondition((value as AmenityCondition) ?? "GOOD")}
              items={CONDITION_OPTIONS}
            >
              <SelectTrigger className="h-11 w-full justify-between">
                <SelectValue placeholder="Select condition" />
              </SelectTrigger>
              <SelectContent>
                {CONDITION_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {error && <p className="text-xs font-medium text-destructive">{error}</p>}

          <DialogFooter>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
