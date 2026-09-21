"use client";

import { Pencil } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useSaveAction } from "@/hooks/use-save-action";
import { updateBio } from "@/lib/api/coach-profile";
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

export function AboutSection({ bio }: { bio: string | null }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(bio ?? "");
  const { saving, error, save } = useSaveAction(() => setOpen(false));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save(() => updateBio(value));
  }

  return (
    <SectionCard
      title="Bio"
      actions={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger
            render={
              <Button variant="secondary" size="icon-sm" className="shadow-md" aria-label="Edit about" />
            }
          >
            <Pencil />
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit about</DialogTitle>
            </DialogHeader>
            <form className="space-y-4" onSubmit={handleSubmit}>
              <Textarea
                className="min-h-32"
                placeholder="Tell athletes and venues about your coaching style, background, and what makes you unique."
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
      {bio ? (
        <p className="whitespace-pre-wrap text-sm text-foreground/90">{bio}</p>
      ) : (
        <p className="text-sm text-muted-foreground">
          Add a short bio so athletes and venues get a sense of who you are.
        </p>
      )}
    </SectionCard>
  );
}
