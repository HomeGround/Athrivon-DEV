"use client";

import { Pencil, Plus, Trash2, Trophy } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useDeleteAction, useSaveAction } from "@/hooks/use-save-action";
import {
  addAchievement,
  deleteAchievement,
  updateAchievement,
  type AchievementInput,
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

type Achievement = CoachProfile["achievements"][number];

export function AchievementsSection({ achievements }: { achievements: Achievement[] }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Achievement | null>(null);
  const [formKey, setFormKey] = useState(0);
  const { deletingId, remove } = useDeleteAction("Remove this achievement?");

  return (
    <SectionCard
      title="Achievements"
      actions={
        <Button
          variant="secondary"
          size="icon-sm"
          className="shadow-md"
          aria-label="Add achievement"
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
      {achievements.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Titles won, athletes produced, or other notable results.
        </p>
      ) : (
        <ul className="space-y-4">
          {achievements.map((achievement) => (
            <li key={achievement.id} className="group flex gap-3">
              <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
                <Trophy className="size-4 text-muted-foreground" />
              </div>
              <div className="flex-1 space-y-0.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-foreground">
                    {achievement.title}
                    {achievement.year && (
                      <span className="ml-2 font-normal text-muted-foreground">
                        {achievement.year}
                      </span>
                    )}
                  </p>
                  <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Edit achievement"
                      onClick={() => {
                        setEditing(achievement);
                        setFormKey((key) => key + 1);
                        setOpen(true);
                      }}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Delete achievement"
                      disabled={deletingId === achievement.id}
                      onClick={() => remove(achievement.id, () => deleteAchievement(achievement.id))}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </div>
                {achievement.description && (
                  <p className="text-sm whitespace-pre-wrap text-foreground/90">
                    {achievement.description}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <AchievementFormDialog
        key={formKey}
        open={open}
        onOpenChange={setOpen}
        editing={editing}
      />
    </SectionCard>
  );
}

function AchievementFormDialog({
  open,
  onOpenChange,
  editing,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: Achievement | null;
}) {
  const [title, setTitle] = useState(editing?.title ?? "");
  const [year, setYear] = useState(editing?.year ? String(editing.year) : "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const { saving, error, save } = useSaveAction(() => onOpenChange(false));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const input: AchievementInput = {
      title,
      year: year ? Number(year) : null,
      description: description || null,
    };

    void save(() =>
      editing ? updateAchievement(editing.id, input) : addAchievement(input)
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Edit achievement" : "Add achievement"}</DialogTitle>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="ach-title">Title</Label>
            <Input
              id="ach-title"
              placeholder="e.g. State Champion, U-19 Doubles"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="ach-year">Year (optional)</Label>
            <Input
              id="ach-year"
              type="number"
              min={1950}
              max={2100}
              value={year}
              onChange={(event) => setYear(event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="ach-description">Description (optional)</Label>
            <Textarea
              id="ach-description"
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
