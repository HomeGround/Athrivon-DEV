"use client";

import { Briefcase, Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useDeleteAction, useSaveAction } from "@/hooks/use-save-action";
import {
  addExperience,
  deleteExperience,
  updateExperience,
  type ExperienceInput,
} from "@/lib/api/coach-profile";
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
import { Textarea } from "@/components/ui/textarea";
import { SectionCard } from "@/features/dashboard/section-card";
import type { CoachProfile } from "@/lib/api/types";

type Experience = CoachProfile["experiences"][number];

function formatMonth(date: string) {
  return new Date(date).toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function toMonthInputValue(date: string) {
  const parsed = new Date(date);
  return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}`;
}

export function ExperienceSection({ experiences }: { experiences: Experience[] }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Experience | null>(null);
  const [formKey, setFormKey] = useState(0);
  const { deletingId, remove } = useDeleteAction("Remove this experience entry?");

  return (
    <SectionCard
      title="Experience"
      actions={
        <Button
          variant="secondary"
          size="icon-sm"
          className="shadow-md"
          aria-label="Add experience"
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
      {experiences.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Add roles, clubs, or organizations you&apos;ve coached at.
        </p>
      ) : (
        <ul className="space-y-5">
          {experiences.map((experience) => (
            <li key={experience.id} className="group flex gap-3">
              <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
                <Briefcase className="size-4 text-muted-foreground" />
              </div>
              <div className="flex-1 space-y-0.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-foreground">{experience.title}</p>
                  <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Edit experience"
                      onClick={() => {
                        setEditing(experience);
                        setFormKey((key) => key + 1);
                        setOpen(true);
                      }}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Delete experience"
                      disabled={deletingId === experience.id}
                      onClick={() => remove(experience.id, () => deleteExperience(experience.id))}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  {experience.organization}
                  {experience.location ? ` · ${experience.location}` : ""}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatMonth(experience.startDate)} –{" "}
                  {experience.endDate ? formatMonth(experience.endDate) : "Present"}
                </p>
                {experience.description && (
                  <p className="pt-1 text-sm whitespace-pre-wrap text-foreground/90">
                    {experience.description}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <ExperienceFormDialog
        key={formKey}
        open={open}
        onOpenChange={setOpen}
        editing={editing}
      />
    </SectionCard>
  );
}

function ExperienceFormDialog({
  open,
  onOpenChange,
  editing,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: Experience | null;
}) {
  const [title, setTitle] = useState(editing?.title ?? "");
  const [organization, setOrganization] = useState(editing?.organization ?? "");
  const [location, setLocation] = useState(editing?.location ?? "");
  const [startDate, setStartDate] = useState(
    editing ? toMonthInputValue(editing.startDate) : ""
  );
  const [endDate, setEndDate] = useState(
    editing?.endDate ? toMonthInputValue(editing.endDate) : ""
  );
  const [current, setCurrent] = useState(editing ? !editing.endDate : true);
  const [description, setDescription] = useState(editing?.description ?? "");
  const { saving, error, save } = useSaveAction(() => onOpenChange(false));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const input: ExperienceInput = {
      title,
      organization,
      location: location || null,
      startDate,
      endDate: current ? null : endDate || null,
      description: description || null,
    };

    void save(() =>
      editing ? updateExperience(editing.id, input) : addExperience(input)
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Edit experience" : "Add experience"}</DialogTitle>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="exp-title">Title</Label>
            <Input
              id="exp-title"
              placeholder="e.g. Head Badminton Coach"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="exp-org">Organization</Label>
            <Input
              id="exp-org"
              placeholder="e.g. Sports Arena Central"
              value={organization}
              onChange={(event) => setOrganization(event.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="exp-location">Location (optional)</Label>
            <Input
              id="exp-location"
              placeholder="e.g. Mumbai"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="exp-start">Start date</Label>
              <Input
                id="exp-start"
                type="month"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="exp-end">End date</Label>
              <Input
                id="exp-end"
                type="month"
                value={endDate}
                disabled={current}
                onChange={(event) => setEndDate(event.target.value)}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input
              type="checkbox"
              className="size-3.5 rounded-sm border border-input"
              checked={current}
              onChange={(event) => setCurrent(event.target.checked)}
            />
            I currently work here
          </label>

          <div className="space-y-2">
            <Label htmlFor="exp-description">Description (optional)</Label>
            <Textarea
              id="exp-description"
              className="min-h-24"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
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
