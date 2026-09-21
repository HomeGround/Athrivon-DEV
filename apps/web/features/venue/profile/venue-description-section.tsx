"use client";

import { Pencil } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useSaveAction } from "@/hooks/use-save-action";
import { updateDescription } from "@/lib/api/venue-profile";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { SectionCard } from "@/features/dashboard/section-card";

export function VenueDescriptionSection({ description }: { description: string | null }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(description ?? "");
  const { saving, error, save } = useSaveAction(() => setOpen(false));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save(() => updateDescription(value));
  }

  return (
    <SectionCard
      title="About this venue"
      actions={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger
            render={
              <Button variant="secondary" size="icon-sm" className="shadow-md" aria-label="Edit description" />
            }
          >
            <Pencil />
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit description</DialogTitle>
            </DialogHeader>
            <form className="space-y-4" onSubmit={handleSubmit}>
              <Textarea
                className="min-h-32"
                placeholder="Tell athletes and coaches about your facility, courts, and what makes it a great place to train."
                value={value}
                onChange={(event) => setValue(event.target.value)}
              />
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
      {description ? (
        <p className="whitespace-pre-wrap text-sm text-foreground/90">{description}</p>
      ) : (
        <p className="text-sm text-muted-foreground">
          Add a short description so athletes and coaches get a sense of your facility.
        </p>
      )}
    </SectionCard>
  );
}
