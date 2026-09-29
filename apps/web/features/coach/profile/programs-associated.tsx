"use client";

import { Dumbbell } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { SectionCard } from "@/features/dashboard/section-card";
import { demoPrograms } from "@/mocks/programs";

export function ProgramsAssociated() {
  return (
    <SectionCard
      title="Programs Associated"
      className="lg:min-h-0 lg:flex-1"
      contentClassName="flex flex-col lg:min-h-0 lg:flex-1"
    >
      <ul className="max-h-[26rem] divide-y divide-border overflow-y-auto overscroll-contain pr-1 lg:max-h-none lg:min-h-0 lg:flex-1">
        {demoPrograms.map((program) => (
          <li key={program.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
            <Avatar className="size-11">
              <AvatarFallback className="rounded-full bg-primary/10 text-primary">
                <Dumbbell className="size-5" />
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-sm font-semibold text-foreground">{program.name}</p>
                <Badge variant="secondary" className="text-[0.65rem]">
                  {program.level}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {program.sport} · {program.durationWeeks} weeks · {program.daysPerWeek}{" "}
                {program.daysPerWeek === 1 ? "day" : "days"}/week
              </p>
              <p className="text-xs text-muted-foreground">{program.description}</p>
            </div>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
