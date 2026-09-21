"use client";

import { Pencil, X } from "lucide-react";
import { useState, type FormEvent, type KeyboardEvent } from "react";
import { useSaveAction } from "@/hooks/use-save-action";
import { updateSkills } from "@/lib/api/coach-profile";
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

export function SkillsSection({ skills }: { skills: string[] }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>(skills);
  const [inputValue, setInputValue] = useState("");
  const { saving, error, save } = useSaveAction(() => setOpen(false));

  function addSkill() {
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
      addSkill();
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save(() => updateSkills(draft));
  }

  return (
    <SectionCard
      title="Skills & specialties"
      actions={
        <Dialog
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (next) setDraft(skills);
          }}
        >
          <DialogTrigger
            render={
              <Button variant="secondary" size="icon-sm" className="shadow-md" aria-label="Edit skills" />
            }
          >
            <Pencil />
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit skills & specialties</DialogTitle>
            </DialogHeader>
            <form className="space-y-4" onSubmit={handleSubmit}>
              <Input
                placeholder="e.g. U-12 age group, Footwork drills — press Enter to add"
                value={inputValue}
                onChange={(event) => setInputValue(event.target.value)}
                onKeyDown={handleKeyDown}
              />
              <div className="flex flex-wrap gap-2">
                {draft.map((skill) => (
                  <Badge key={skill} variant="secondary" className="gap-1 pr-1.5">
                    {skill}
                    <button
                      type="button"
                      onClick={() => setDraft((current) => current.filter((item) => item !== skill))}
                      className="rounded-full p-0.5 hover:bg-foreground/10"
                      aria-label={`Remove ${skill}`}
                    >
                      <X className="size-3" />
                    </button>
                  </Badge>
                ))}
                {draft.length === 0 && (
                  <p className="text-xs text-muted-foreground">No skills added yet.</p>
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
      {skills.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {skills.map((skill) => (
            <Badge key={skill} variant="secondary">
              {skill}
            </Badge>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Add sub-disciplines, age groups, or training styles you specialize in.
        </p>
      )}
    </SectionCard>
  );
}
