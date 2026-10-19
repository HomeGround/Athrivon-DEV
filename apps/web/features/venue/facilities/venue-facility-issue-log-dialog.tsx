"use client";

import { CheckCircle2, Circle, CircleDot } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useSaveAction } from "@/hooks/use-save-action";
import { addFacilityIssue, updateFacilityIssueStatus } from "@/lib/api/venue-sport-facilities";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import type { IssueStatus, VenueSportIssue } from "@/lib/api/types";

const STATUS_STYLES: Record<IssueStatus, { label: string; className: string; icon: typeof Circle }> = {
  OPEN: { label: "Open", className: "bg-destructive/10 text-destructive border-transparent", icon: Circle },
  IN_PROGRESS: {
    label: "In progress",
    className: "bg-amber-500/10 text-amber-600 border-transparent dark:text-amber-400",
    icon: CircleDot,
  },
  RESOLVED: {
    label: "Resolved",
    className: "bg-emerald-500/10 text-emerald-600 border-transparent dark:text-emerald-400",
    icon: CheckCircle2,
  },
};

// PRE-LAUNCH: this dialog is view-only for venues — reporting an issue and
// marking its status is meant to belong to whoever actually uses the
// facility (coach/parent/athlete), which isn't built yet. The write
// handlers/API calls below are kept intact, just not rendered. Flip to
// false to restore. See PRE_LAUNCH_CHANGES.md.
const PRE_LAUNCH_VIEW_ONLY_ISSUE_LOG = true;

function IssueStatusBadge({ status }: { status: IssueStatus }) {
  const { label, className, icon: Icon } = STATUS_STYLES[status];
  return (
    <Badge className={className}>
      <Icon className="mr-1 size-3" />
      {label}
    </Badge>
  );
}

/** Running maintenance log for one facility instance — report a new issue, or move an existing one through open → in progress → resolved. */
export function VenueFacilityIssueLogDialog({
  open,
  onOpenChange,
  sportId,
  facilityId,
  facilityLabel,
  issues,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sportId: string;
  facilityId: string;
  facilityLabel: string;
  issues: VenueSportIssue[];
}) {
  const [description, setDescription] = useState("");
  const { saving, error, save } = useSaveAction(() => setDescription(""));
  const { saving: updatingStatus, save: saveStatus } = useSaveAction();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save(() => addFacilityIssue(sportId, facilityId, description.trim()));
  }

  function advanceStatus(issue: VenueSportIssue) {
    const next: IssueStatus =
      issue.status === "OPEN" ? "IN_PROGRESS" : issue.status === "IN_PROGRESS" ? "RESOLVED" : "OPEN";
    void saveStatus(() => updateFacilityIssueStatus(sportId, facilityId, issue.id, next));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Issue log — {facilityLabel}</DialogTitle>
        </DialogHeader>

        {issues.length === 0 ? (
          <p className="text-sm text-muted-foreground">No issues reported yet.</p>
        ) : (
          <ul className="max-h-64 space-y-3 overflow-y-auto pr-1">
            {issues.map((issue) => (
              <li key={issue.id} className="rounded-xl border border-border p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm text-foreground">{issue.description}</p>
                  <IssueStatusBadge status={issue.status} />
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">
                    Reported {new Date(issue.reportedAt).toLocaleDateString()}
                  </p>
                  {!PRE_LAUNCH_VIEW_ONLY_ISSUE_LOG && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      disabled={updatingStatus}
                      onClick={() => advanceStatus(issue)}
                    >
                      {issue.status === "OPEN" && "Mark in progress"}
                      {issue.status === "IN_PROGRESS" && "Mark resolved"}
                      {issue.status === "RESOLVED" && "Reopen"}
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {!PRE_LAUNCH_VIEW_ONLY_ISSUE_LOG && (
          <form className="space-y-2 border-t border-border pt-4" onSubmit={handleSubmit}>
            <Textarea
              placeholder="Report a new issue with this facility…"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              required
              rows={2}
            />
            {error && <p className="text-xs font-medium text-destructive">{error}</p>}
            <DialogFooter>
              <Button type="submit" disabled={saving || !description.trim()}>
                {saving ? "Reporting…" : "Report issue"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
