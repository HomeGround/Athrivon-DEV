"use client";

import { Pencil, X } from "lucide-react";
import { useState, type FormEvent, type KeyboardEvent } from "react";
import { useSaveAction } from "@/hooks/use-save-action";
import { updateAmenities } from "@/lib/api/venue-profile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { SectionCard } from "@/features/dashboard/section-card";

export function VenueGeneralAmenitiesSection({ amenities }: { amenities: string[] }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>(amenities);
  const [inputValue, setInputValue] = useState("");
  const { saving, error, save } = useSaveAction(() => setOpen(false));

  function addAmenity() {
    const trimmed = inputValue.trim();
    if (!trimmed || draft.includes(trimmed)) {
      setInputValue("");
      return;
    }
    setDraft((current) => [...current, trimmed]);
    setInputValue("");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addAmenity();
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save(() => updateAmenities(draft));
  }

  return (
    <SectionCard
      title="Amenities"
      actions={
        <Dialog
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (next) setDraft(amenities);
          }}
        >
          <DialogTrigger
            render={
              <Button variant="secondary" size="icon-sm" className="shadow-md" aria-label="Edit amenities" />
            }
          >
            <Pencil />
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit amenities</DialogTitle>
            </DialogHeader>
            <form className="space-y-4" onSubmit={handleSubmit}>
              <Input
                placeholder="e.g. Parking, Changing Rooms — press Enter to add"
                value={inputValue}
                onChange={(event) => setInputValue(event.target.value)}
                onKeyDown={handleKeyDown}
              />
              <div className="flex flex-wrap gap-2">
                {draft.map((amenity) => (
                  <Badge key={amenity} variant="secondary" className="gap-1 pr-1.5">
                    {amenity}
                    <button
                      type="button"
                      onClick={() => setDraft((current) => current.filter((item) => item !== amenity))}
                      className="rounded-full p-0.5 hover:bg-foreground/10"
                      aria-label={`Remove ${amenity}`}
                    >
                      <X className="size-3" />
                    </button>
                  </Badge>
                ))}
                {draft.length === 0 && (
                  <p className="text-xs text-muted-foreground">No amenities added yet.</p>
                )}
              </div>
              {error && <p className="text-xs font-medium text-destructive">{error}</p>}
              <DialogFooter>
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving…" : "Save changes"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      }
    >
      {amenities.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {amenities.map((amenity) => (
            <Badge key={amenity} variant="secondary">
              {amenity}
            </Badge>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Add what your facility offers — parking, changing rooms, floodlights, and more.
        </p>
      )}
    </SectionCard>
  );
}
