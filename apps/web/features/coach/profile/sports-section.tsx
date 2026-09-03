"use client";

import { Dumbbell, Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useDeleteAction, useSaveAction } from "@/hooks/use-save-action";
import { addSport, deleteSport, updateSport, type SportInput } from "@/lib/api/coach-profile";
import { Badge } from "@/components/ui/badge";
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
import { SectionCard } from "./section-card";
import type { CoachSport, Sport } from "@/lib/api/types";

export function SportsSection({
  sports,
  sportOptions,
}: {
  sports: CoachSport[];
  /** The platform's active sport catalog, for the add/edit form's picker. */
  sportOptions: Sport[];
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CoachSport | null>(null);
  const [formKey, setFormKey] = useState(0);
  const { deletingId, remove } = useDeleteAction("Remove this sport?");

  return (
    <SectionCard
      title="Sports"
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
          Add the sports you coach, with your experience and price for each.
        </p>
      ) : (
        <ul className="space-y-4">
          {sports.map((sport) => (
            <li key={sport.id} className="group flex items-start gap-3">
              <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
                <Dumbbell className="size-4 text-muted-foreground" />
              </div>
              <div className="flex-1 space-y-0.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    {sport.sport.name}
                    {sport.isPrimary && (
                      <Badge variant="secondary" className="text-xs">
                        Primary
                      </Badge>
                    )}
                  </div>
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
                  {sport.experienceYears} {sport.experienceYears === 1 ? "year" : "years"}{" "}
                  experience · ₹{sport.pricePerSession}/session
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <SportFormDialog
        key={formKey}
        open={open}
        onOpenChange={setOpen}
        editing={editing}
        sportOptions={sportOptions}
      />
    </SectionCard>
  );
}

function SportFormDialog({
  open,
  onOpenChange,
  editing,
  sportOptions,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: CoachSport | null;
  sportOptions: Sport[];
}) {
  const [sportId, setSportId] = useState(editing?.sportId ?? "");
  const [experienceYears, setExperienceYears] = useState(
    editing ? String(editing.experienceYears) : ""
  );
  const [pricePerSession, setPricePerSession] = useState(
    editing ? String(editing.pricePerSession) : ""
  );
  const [isPrimary, setIsPrimary] = useState(editing?.isPrimary ?? false);
  const { saving, error, save } = useSaveAction(() => onOpenChange(false));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const input: SportInput = {
      sportId,
      experienceYears: Number(experienceYears),
      pricePerSession: Number(pricePerSession),
      isPrimary,
    };

    void save(() => (editing ? updateSport(editing.id, input) : addSport(input)));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Edit sport" : "Add sport"}</DialogTitle>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label>Sport</Label>
            <Select
              value={sportId}
              onValueChange={(value) => setSportId(value ?? "")}
              // base-ui's Select.Value shows the raw sportId in the trigger
              // unless `items` is given to look the label up from.
              items={sportOptions.map((option) => ({ value: option.id, label: option.name }))}
            >
              <SelectTrigger className="h-11 w-full justify-between">
                <SelectValue placeholder="Select a sport" />
              </SelectTrigger>
              <SelectContent>
                {sportOptions.map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {option.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="sport-experience">Years of experience</Label>
              <Input
                id="sport-experience"
                type="number"
                min={0}
                value={experienceYears}
                onChange={(event) => setExperienceYears(event.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sport-price">Price per session (₹)</Label>
              <Input
                id="sport-price"
                type="number"
                min={0}
                value={pricePerSession}
                onChange={(event) => setPricePerSession(event.target.value)}
                required
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input
              type="checkbox"
              className="size-3.5 rounded-sm border border-input"
              checked={isPrimary}
              disabled={Boolean(editing?.isPrimary)}
              onChange={(event) => setIsPrimary(event.target.checked)}
            />
            {editing?.isPrimary
              ? "This is your primary sport"
              : "Make this my primary sport"}
          </label>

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
