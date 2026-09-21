"use client";

import { useState, type FormEvent } from "react";
import { useSaveAction } from "@/hooks/use-save-action";
import { setFacilityAvailability, type AvailabilityDayInput } from "@/lib/api/venue-sport-facilities";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { VenueSportAvailability, Weekday } from "@/lib/api/types";

const WEEKDAYS: { value: Weekday; label: string }[] = [
  { value: "MONDAY", label: "Monday" },
  { value: "TUESDAY", label: "Tuesday" },
  { value: "WEDNESDAY", label: "Wednesday" },
  { value: "THURSDAY", label: "Thursday" },
  { value: "FRIDAY", label: "Friday" },
  { value: "SATURDAY", label: "Saturday" },
  { value: "SUNDAY", label: "Sunday" },
];

interface DayFormState {
  openTime: string;
  closeTime: string;
  isClosed: boolean;
}

function buildInitialState(existing: VenueSportAvailability[]): Record<Weekday, DayFormState> {
  const byWeekday = new Map(existing.map((day) => [day.weekday, day]));
  return Object.fromEntries(
    WEEKDAYS.map(({ value }) => {
      const found = byWeekday.get(value);
      return [
        value,
        {
          openTime: found?.openTime ?? "",
          closeTime: found?.closeTime ?? "",
          isClosed: found?.isClosed ?? false,
        },
      ];
    })
  ) as Record<Weekday, DayFormState>;
}

/** Weekly availability editor for one facility instance — one row per day, each with its own hours or a closed toggle. */
export function VenueFacilityAvailabilityDialog({
  open,
  onOpenChange,
  sportId,
  facilityId,
  facilityLabel,
  availability,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sportId: string;
  facilityId: string;
  facilityLabel: string;
  availability: VenueSportAvailability[];
}) {
  const [days, setDays] = useState<Record<Weekday, DayFormState>>(() =>
    buildInitialState(availability)
  );
  const { saving, error, save } = useSaveAction(() => onOpenChange(false));

  function updateDay(weekday: Weekday, patch: Partial<DayFormState>) {
    setDays((current) => ({ ...current, [weekday]: { ...current[weekday], ...patch } }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const input: AvailabilityDayInput[] = WEEKDAYS.map(({ value }) => ({
      weekday: value,
      openTime: days[value].isClosed ? null : days[value].openTime || null,
      closeTime: days[value].isClosed ? null : days[value].closeTime || null,
      isClosed: days[value].isClosed,
    }));

    void save(() => setFacilityAvailability(sportId, facilityId, input));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Weekly hours — {facilityLabel}</DialogTitle>
        </DialogHeader>
        <form className="space-y-3" onSubmit={handleSubmit}>
          {WEEKDAYS.map(({ value, label }) => (
            <div key={value} className="flex items-center gap-3">
              <span className="w-24 shrink-0 text-sm font-medium text-foreground">{label}</span>
              <label className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={days[value].isClosed}
                  onChange={(event) => updateDay(value, { isClosed: event.target.checked })}
                  className="size-4 shrink-0 rounded-sm border border-input"
                />
                Closed
              </label>
              <Input
                type="time"
                className="h-9"
                disabled={days[value].isClosed}
                value={days[value].openTime}
                onChange={(event) => updateDay(value, { openTime: event.target.value })}
              />
              <span className="text-muted-foreground">–</span>
              <Input
                type="time"
                className="h-9"
                disabled={days[value].isClosed}
                value={days[value].closeTime}
                onChange={(event) => updateDay(value, { closeTime: event.target.value })}
              />
            </div>
          ))}

          {error && <p className="text-xs font-medium text-destructive">{error}</p>}

          <DialogFooter>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save hours"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
