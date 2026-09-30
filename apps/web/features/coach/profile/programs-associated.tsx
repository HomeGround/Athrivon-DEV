"use client";

import { Dumbbell } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { SectionCard } from "@/features/dashboard/section-card";
import type { CoachProgram } from "@/lib/api/types";

export function ProgramsAssociated({ programs }: { programs: CoachProgram[] | undefined }) {
  const list = programs ?? [];
  return (
    <SectionCard
      title="Programs Associated"
      className="lg:min-h-0 lg:flex-1"
      contentClassName="flex flex-col lg:min-h-0 lg:flex-1"
    >
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No programs assigned yet.
        </p>
      ) : (
        <ul className="max-h-[26rem] divide-y divide-border overflow-y-auto overscroll-contain pr-1 lg:max-h-none lg:min-h-0 lg:flex-1">
          {list.map(({ id, program }) => (
            <li key={id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
              <Avatar className="size-11">
                <AvatarFallback className="rounded-full bg-primary/10 text-primary">
                  <Dumbbell className="size-5" />
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="text-sm font-semibold text-foreground">{program.name}</p>
                  {program.level && (
                    <Badge variant="secondary" className="text-[0.65rem]">
                      {program.level}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {program.sport.name} · {program.durationWeeks} weeks ·{" "}
                  {program.sessionsPerWeek}{" "}
                  {program.sessionsPerWeek === 1 ? "session" : "sessions"}/week
                </p>
                {program.description && (
                  <p className="text-xs text-muted-foreground">{program.description}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
