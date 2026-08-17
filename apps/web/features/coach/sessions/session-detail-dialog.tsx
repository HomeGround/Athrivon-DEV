"use client";

import { CalendarClock, Info, MapPin, Sparkles, Star, UserX } from "lucide-react";
import { useState, type FormEvent } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  assessedLevels,
  computeCumulativeScore,
  getSkillsForSport,
  type AssessedLevel,
  type EvaluationEvent,
  type EvaluationLevel,
  type EvaluationResult,
  type SkillScore,
} from "./evaluation";

const levelStyles: Record<EvaluationLevel, string> = {
  Beginner: "bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30",
  Intermediate: "bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/30",
  Advanced: "bg-violet-500/15 text-violet-400 ring-1 ring-violet-500/30",
};

// Shared action colors so every button that triggers or confirms the same
// action reads as the same color, wherever it shows up in the dialog. Same
// "glass" treatment as the Unavailable slots on the availability grid —
// translucent tint + soft ring — but white text throughout for legibility.
const actionButtonStyles = {
  // Royal blue, matching the Athrivon logo mark.
  evaluate: "bg-[#1944F1]/30 text-white ring-1 ring-[#1944F1]/60 hover:bg-[#1944F1]/40",
  // Reserved for the one genuinely destructive action.
  cancel: "bg-destructive/30 text-white ring-1 ring-destructive/60 hover:bg-destructive/40",
  // Cool slate rather than flat neutral grey — ties into the same cool
  // family as blue/violet instead of reading as a totally separate axis.
  noShow: "bg-slate-400/30 text-white ring-1 ring-slate-400/60 hover:bg-slate-400/40",
  // Teal — cool and distinct from blue/grey/red.
  reschedule: "bg-teal-400/30 text-white ring-1 ring-teal-400/60 hover:bg-teal-400/40",
};

type Step = "details" | "cancel-confirm" | "reschedule" | "no-show-confirm" | "complete-evaluation";

function formatDateRange(start: Date, end: Date) {
  const dateLabel = start.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const startLabel = start.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const endLabel = end.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return `${dateLabel} · ${startLabel} – ${endLabel}`;
}

function toDateInputValue(date: Date) {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
}

function toTimeInputValue(date: Date) {
  return date.toTimeString().slice(0, 5);
}

function StarRating({
  value,
  onChange,
  size = "size-5",
}: {
  value: number;
  onChange?: (next: number) => void;
  size?: string;
}) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((position) => {
        const filled = position <= value;
        const star = (
          <Star
            className={cn(
              size,
              "transition-colors",
              filled ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30"
            )}
          />
        );
        if (!onChange) return <span key={position}>{star}</span>;
        return (
          <button
            key={position}
            type="button"
            onClick={() => onChange(position)}
            aria-label={`${position} out of 5`}
            className="p-0.5"
          >
            {star}
          </button>
        );
      })}
    </div>
  );
}

export function SessionDetailDialog({
  event,
  open,
  onOpenChange,
  onCancelSession,
  onRescheduleSession,
  onMarkNoShow,
  onCompleteEvaluation,
  onCheckConflict,
}: {
  event: EvaluationEvent | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCancelSession: (id: string) => void;
  onRescheduleSession: (id: string, start: Date, end: Date) => void;
  onMarkNoShow: (id: string) => void;
  onCompleteEvaluation: (id: string, result: EvaluationResult) => void;
  onCheckConflict: (start: Date, end: Date, excludeId: string) => boolean;
}) {
  const [step, setStep] = useState<Step>("details");
  const [newDate, setNewDate] = useState(() => (event ? toDateInputValue(event.start) : ""));
  const [newTime, setNewTime] = useState(() => (event ? toTimeInputValue(event.start) : ""));
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);

  const [skillScores, setSkillScores] = useState<SkillScore[]>(() => {
    if (!event) return [];
    if (event.evaluation) return event.evaluation.skillScores;
    return getSkillsForSport(event.sport).map((skill) => ({ skill, score: 0 }));
  });
  const [assessedLevel, setAssessedLevel] = useState<AssessedLevel>(
    () => event?.evaluation?.level ?? event?.level ?? "Beginner"
  );
  const [passed, setPassed] = useState<"pass" | "fail" | null>(() =>
    event?.evaluation ? (event.evaluation.passed ? "pass" : "fail") : null
  );
  const [coachNotes, setCoachNotes] = useState(() => event?.evaluation?.coachNotes ?? "");

  if (!event) return null;

  const durationMs = event.end.getTime() - event.start.getTime();
  const cumulativeScore = computeCumulativeScore(skillScores);
  const allSkillsScored = skillScores.every((entry) => entry.score > 0);
  const canSubmitEvaluation = allSkillsScored && passed !== null;

  function handleRescheduleSubmit(formEvent: FormEvent) {
    formEvent.preventDefault();
    if (!newDate || !newTime || !event) return;
    const start = new Date(`${newDate}T${newTime}`);
    const end = new Date(start.getTime() + durationMs);
    if (onCheckConflict(start, end, event.id)) {
      setRescheduleError("Can't reschedule — another session is already booked at that time.");
      return;
    }
    setRescheduleError(null);
    onRescheduleSession(event.id, start, end);
    onOpenChange(false);
  }

  function handleCancelConfirm() {
    if (!event) return;
    onCancelSession(event.id);
    onOpenChange(false);
  }

  function handleNoShowConfirm() {
    if (!event) return;
    onMarkNoShow(event.id);
    onOpenChange(false);
  }

  function handleEvaluationSubmit(formEvent: FormEvent) {
    formEvent.preventDefault();
    if (!event || !canSubmitEvaluation || passed === null) return;
    onCompleteEvaluation(event.id, {
      skillScores,
      cumulativeScore,
      level: assessedLevel,
      passed: passed === "pass",
      coachNotes: coachNotes.trim() || undefined,
    });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {step === "details" && (
          <>
            <DialogHeader>
              <DialogTitle>{event.athleteName}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="border-transparent bg-muted text-foreground">
                  {event.sport}
                </Badge>
                <Badge variant="outline" className={cn("border-transparent", levelStyles[event.level])}>
                  {event.level} evaluation
                </Badge>
                {event.status === "completed" && event.evaluation && (
                  <Badge
                    variant="outline"
                    className={cn(
                      "border-transparent",
                      event.evaluation.passed
                        ? "bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30"
                        : "bg-destructive/15 text-destructive ring-1 ring-destructive/30"
                    )}
                  >
                    {event.evaluation.passed ? "Passed" : "Failed"}
                  </Badge>
                )}
                {event.status === "no-show" && (
                  <Badge
                    variant="outline"
                    className="border-transparent bg-muted-foreground/15 text-muted-foreground ring-1 ring-border"
                  >
                    No-show
                  </Badge>
                )}
              </div>

              <div className="space-y-2.5 text-sm">
                <div className="flex items-center gap-2.5 text-foreground">
                  <CalendarClock className="size-4 shrink-0 text-muted-foreground" />
                  {formatDateRange(event.start, event.end)}
                </div>
                <div className="flex items-center gap-2.5 text-foreground">
                  <MapPin className="size-4 shrink-0 text-muted-foreground" />
                  {event.venue}
                </div>
                <div className="flex items-start gap-2.5 text-foreground">
                  <Sparkles className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <span>Focus: {event.focus}</span>
                </div>
                {event.notes && (
                  <div className="flex items-start gap-2.5 text-muted-foreground">
                    <Info className="mt-0.5 size-4 shrink-0" />
                    <span>{event.notes}</span>
                  </div>
                )}
              </div>

              {event.status === "completed" && event.evaluation && (
                <div className="space-y-3 rounded-2xl bg-muted/40 p-4 ring-1 ring-border">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-foreground">Evaluation result</span>
                    <span className="text-sm font-semibold text-foreground">
                      {event.evaluation.cumulativeScore.toFixed(1)} / 5 · {event.evaluation.level}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {event.evaluation.skillScores.map((entry) => (
                      <div key={entry.skill} className="flex items-center justify-between gap-3">
                        <span className="text-xs text-muted-foreground">{entry.skill}</span>
                        <StarRating value={entry.score} size="size-3.5" />
                      </div>
                    ))}
                  </div>
                  {event.evaluation.coachNotes && (
                    <p className="text-xs text-muted-foreground">{event.evaluation.coachNotes}</p>
                  )}
                </div>
              )}

              {event.status === "no-show" && (
                <div className="flex items-center gap-2.5 rounded-2xl bg-muted/40 p-4 text-sm text-muted-foreground ring-1 ring-border">
                  <UserX className="size-4 shrink-0" />
                  <span>{event.athleteName}{" "}didn&apos;t show up for this evaluation.</span>
                </div>
              )}
            </div>

            {event.status === "upcoming" && (
              <DialogFooter className="flex-col gap-2 sm:flex-col sm:items-stretch">
                <Button className={cn("w-full", actionButtonStyles.evaluate)} onClick={() => setStep("complete-evaluation")}>
                  Complete evaluation
                </Button>
                <div className="flex gap-2">
                  <Button className={cn("flex-1", actionButtonStyles.noShow)} onClick={() => setStep("no-show-confirm")}>
                    Mark no-show
                  </Button>
                  <Button className={cn("flex-1", actionButtonStyles.reschedule)} onClick={() => setStep("reschedule")}>
                    Reschedule
                  </Button>
                </div>
                <Button className={cn("w-full", actionButtonStyles.cancel)} onClick={() => setStep("cancel-confirm")}>
                  Cancel session
                </Button>
              </DialogFooter>
            )}

            {event.status === "completed" && (
              <DialogFooter className="gap-2 sm:justify-end">
                <Button className={actionButtonStyles.evaluate} onClick={() => setStep("complete-evaluation")}>
                  Edit evaluation
                </Button>
              </DialogFooter>
            )}

            {event.status === "no-show" && (
              <DialogFooter className="gap-2 sm:justify-end">
                <Button className={actionButtonStyles.reschedule} onClick={() => setStep("reschedule")}>
                  Reschedule
                </Button>
              </DialogFooter>
            )}
          </>
        )}

        {step === "cancel-confirm" && (
          <>
            <DialogHeader>
              <DialogTitle>Cancel this session?</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">
              {event.athleteName} will be notified that the {event.level.toLowerCase()} evaluation on{" "}
              {formatDateRange(event.start, event.end)} at {event.venue}
              {" "}has been cancelled. This can&apos;t be undone.
            </p>
            <DialogFooter className="gap-2 sm:justify-between">
              <Button variant="outline" onClick={() => setStep("details")}>
                Keep session
              </Button>
              <Button className={actionButtonStyles.cancel} onClick={handleCancelConfirm}>
                Yes, cancel session
              </Button>
            </DialogFooter>
          </>
        )}

        {step === "no-show-confirm" && (
          <>
            <DialogHeader>
              <DialogTitle>Mark as no-show?</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">
              This marks {event.athleteName}&apos;s {event.level.toLowerCase()} evaluation on{" "}
              {formatDateRange(event.start, event.end)}
              {" "}as missed. No evaluation score will be recorded.
            </p>
            <DialogFooter className="gap-2 sm:justify-between">
              <Button variant="outline" onClick={() => setStep("details")}>
                Never mind
              </Button>
              <Button className={actionButtonStyles.noShow} onClick={handleNoShowConfirm}>
                Yes, mark no-show
              </Button>
            </DialogFooter>
          </>
        )}

        {step === "reschedule" && (
          <>
            <DialogHeader>
              <DialogTitle>Reschedule session</DialogTitle>
            </DialogHeader>
            <form className="space-y-4" onSubmit={handleRescheduleSubmit}>
              <p className="text-sm text-muted-foreground">
                Pick a new date and time for {event.athleteName}&apos;s evaluation. They&apos;ll be asked to
                confirm the change.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="reschedule-date">Date</Label>
                  <Input
                    id="reschedule-date"
                    type="date"
                    value={newDate}
                    onChange={(changeEvent) => {
                      setNewDate(changeEvent.target.value);
                      setRescheduleError(null);
                    }}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reschedule-time">Time</Label>
                  <Input
                    id="reschedule-time"
                    type="time"
                    value={newTime}
                    onChange={(changeEvent) => {
                      setNewTime(changeEvent.target.value);
                      setRescheduleError(null);
                    }}
                    required
                  />
                </div>
              </div>
              {rescheduleError && (
                <p className="text-xs font-medium text-destructive">{rescheduleError}</p>
              )}
              <DialogFooter className="gap-2 sm:justify-between">
                <Button type="button" variant="outline" onClick={() => setStep("details")}>
                  Back
                </Button>
                <Button type="submit" className={actionButtonStyles.reschedule}>
                  Send reschedule request
                </Button>
              </DialogFooter>
            </form>
          </>
        )}

        {step === "complete-evaluation" && (
          <>
            <DialogHeader>
              <DialogTitle>Complete evaluation</DialogTitle>
            </DialogHeader>
            <form className="space-y-4" onSubmit={handleEvaluationSubmit}>
              <p className="text-sm text-muted-foreground">
                Score {event.athleteName}
                {" "}on each skill, then set the overall level and result.
              </p>

              <div className="space-y-2.5 rounded-2xl bg-muted/40 p-4 ring-1 ring-border">
                {skillScores.map((entry, index) => (
                  <div key={entry.skill} className="flex items-center justify-between gap-3">
                    <span className="text-sm text-foreground">{entry.skill}</span>
                    <StarRating
                      value={entry.score}
                      onChange={(next) =>
                        setSkillScores((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, score: next } : item
                          )
                        )
                      }
                    />
                  </div>
                ))}
                <div className="flex items-center justify-between border-t border-border pt-2.5 text-sm font-semibold text-foreground">
                  <span>Cumulative score</span>
                  <span>{cumulativeScore.toFixed(1)} / 5</span>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Assessed level</Label>
                <Select value={assessedLevel} onValueChange={(value) => setAssessedLevel(value as AssessedLevel)}>
                  <SelectTrigger className="h-11 w-full justify-between">
                    <SelectValue placeholder="Select a level" />
                  </SelectTrigger>
                  <SelectContent>
                    {assessedLevels.map((level) => (
                      <SelectItem key={level} value={level}>
                        {level}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Result</Label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPassed("pass")}
                    className={cn(
                      "flex-1 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors",
                      passed === "pass"
                        ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-400"
                        : "border-border text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Pass
                  </button>
                  <button
                    type="button"
                    onClick={() => setPassed("fail")}
                    className={cn(
                      "flex-1 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors",
                      passed === "fail"
                        ? "border-destructive/50 bg-destructive/15 text-destructive"
                        : "border-border text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Fail
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="coach-notes">Notes for the athlete (optional)</Label>
                <Textarea
                  id="coach-notes"
                  className="min-h-20"
                  placeholder="What should this athlete work on next?"
                  value={coachNotes}
                  onChange={(changeEvent) => setCoachNotes(changeEvent.target.value)}
                />
              </div>

              <DialogFooter className="gap-2 sm:justify-between">
                <Button type="button" variant="outline" onClick={() => setStep("details")}>
                  Back
                </Button>
                <Button
                  type="submit"
                  disabled={!canSubmitEvaluation}
                  className={actionButtonStyles.evaluate}
                >
                  Save evaluation
                </Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
