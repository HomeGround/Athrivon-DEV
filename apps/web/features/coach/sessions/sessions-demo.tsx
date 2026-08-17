"use client";

import { motion } from "motion/react";
import { CalendarClock, Check, X } from "lucide-react";
import { Fragment, useMemo, useState } from "react";
import { UpcomingSessionsCalendar } from "./upcoming-sessions-calendar";
import { cn } from "@/lib/utils";
import {
  availabilityHours,
  formatHour,
  weekDays,
  type BlockedSlot,
} from "./availability";
import { initialBlockedSlots } from "@/mocks/sessions";

type SessionsView = "availability" | "upcoming";

export function SessionsDemo() {
  const [view, setView] = useState<SessionsView>("availability");
  const [blockedSlots, setBlockedSlots] = useState<BlockedSlot[]>(initialBlockedSlots);
  const [hovered, setHovered] = useState<{ day: number; hour: number } | null>(null);

  // The grid renders 7×16 cells and re-renders on every hover move — an
  // indexed lookup keeps that a constant-time check per cell.
  const blockedByCell = useMemo(
    () => new Map(blockedSlots.map((slot) => [`${slot.day}-${slot.hour}`, slot])),
    [blockedSlots]
  );

  function blockedAt(day: number, hour: number) {
    return blockedByCell.get(`${day}-${hour}`);
  }

  function toggleSlot(day: number, hour: number) {
    const existing = blockedAt(day, hour);
    if (existing) {
      setBlockedSlots((current) => current.filter((slot) => slot.id !== existing.id));
    } else {
      setBlockedSlots((current) => [...current, { id: `blocked-${Date.now()}`, day, hour }]);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 pb-16 xl:max-w-[1320px]">
      <div className="px-2 py-8 sm:px-4">
        <div className="animate-fade-in-up space-y-1.5">
          <h1 className="flex items-center gap-2 font-heading text-3xl font-semibold text-foreground sm:text-4xl">
            <CalendarClock className="size-7" />
            My Sessions
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            You&apos;re available for evaluation sessions by default — mark the hours
            you&apos;re not free.
          </p>
        </div>

        <div className="mt-4 inline-flex items-center gap-1 rounded-full bg-muted p-1">
          <button
            type="button"
            onClick={() => setView("availability")}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              view === "availability"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Availability
          </button>
          <button
            type="button"
            onClick={() => setView("upcoming")}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              view === "upcoming"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Upcoming Evaluations
          </button>
        </div>
      </div>

      {view === "availability" && (
      <div className="animate-fade-in-up overflow-hidden rounded-3xl bg-card ring-1 ring-foreground/10 transition-shadow duration-300 hover:shadow-lg hover:shadow-black/20 [animation-delay:100ms]">
        <div className="flex flex-wrap items-center justify-between gap-2 px-6 pt-6">
          <div>
            <h2 className="font-heading text-lg font-medium text-foreground">
              Weekly availability
            </h2>
            <p className="text-xs text-muted-foreground">
              Click a slot to mark it unavailable, or an unavailable slot to open it back up.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-muted-foreground/40 ring-1 ring-border" />
              Available
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-destructive/70 ring-1 ring-destructive/50" />
              Unavailable
            </span>
          </div>
        </div>

        <p className="px-6 pt-3 text-xs text-muted-foreground lg:hidden">
          Swipe sideways to see all hours →
        </p>

        <div
          className="overflow-x-auto p-6"
          onMouseLeave={() => setHovered(null)}
        >
          <div className="grid min-w-[1068px] grid-cols-[44px_repeat(16,64px)] gap-1 sm:min-w-[1460px] sm:grid-cols-[52px_repeat(16,88px)] sm:gap-1.5 lg:min-w-[1816px] lg:grid-cols-[56px_repeat(16,110px)]">
            <div />
            {availabilityHours.map((hour) => (
              <div
                key={hour}
                className={cn(
                  "pb-2 text-center text-xs font-semibold transition-colors duration-150",
                  hovered?.hour === hour ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {formatHour(hour)}
              </div>
            ))}

            {weekDays.map((day, dayIndex) => (
              <Fragment key={day}>
                <div
                  className={cn(
                    "flex items-center justify-end pr-2 text-xs font-semibold transition-colors duration-150",
                    hovered?.day === dayIndex ? "text-foreground" : "text-muted-foreground"
                  )}
                >
                  {day}
                </div>
                {availabilityHours.map((hour) => {
                  const blocked = blockedAt(dayIndex, hour);
                  const inFocusedRow = hovered?.day === dayIndex;
                  const inFocusedCol = hovered?.hour === hour;
                  const isHoveredCell = hovered?.day === dayIndex && hovered?.hour === hour;
                  const isDimmed = hovered !== null && !inFocusedRow && !inFocusedCol;

                  return (
                    <motion.button
                      key={hour}
                      type="button"
                      onMouseEnter={() => setHovered({ day: dayIndex, hour })}
                      onClick={() => toggleSlot(dayIndex, hour)}
                      whileHover={{ scale: 1.045 }}
                      whileTap={{ scale: 0.96 }}
                      transition={{ type: "spring", stiffness: 450, damping: 25 }}
                      className={cn(
                        "group relative flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg px-1.5 py-1 transition-[opacity,background-color,box-shadow] duration-150 sm:min-h-14 sm:px-2",
                        isDimmed && "opacity-40",
                        blocked
                          ? "bg-destructive/20 ring-1 ring-destructive/50 hover:bg-green-500/15 hover:ring-green-500/40"
                          : cn(
                              "bg-muted/40 ring-1 ring-border hover:bg-destructive/15 hover:ring-destructive/40",
                              (inFocusedRow || inFocusedCol) && "bg-muted/70"
                            ),
                        isHoveredCell && "shadow-md shadow-black/20"
                      )}
                    >
                      {blocked ? (
                        <>
                          <span className="flex items-center gap-1 text-xs font-semibold text-destructive group-hover:hidden">
                            <X className="size-3.5" />
                            <span className="hidden sm:inline">Unavailable</span>
                          </span>
                          <span className="hidden items-center gap-1 text-xs font-semibold text-green-600 group-hover:flex">
                            <Check className="size-3.5" />
                            Make available
                          </span>
                        </>
                      ) : (
                        <span className="hidden items-center gap-1 text-xs font-semibold text-destructive group-hover:flex">
                          <X className="size-3.5" />
                          Mark unavailable
                        </span>
                      )}
                    </motion.button>
                  );
                })}
              </Fragment>
            ))}
          </div>
        </div>
      </div>
      )}

      {view === "upcoming" && (
      <div className="animate-fade-in-up overflow-hidden rounded-3xl bg-card ring-1 ring-foreground/10 transition-shadow duration-300 hover:shadow-lg hover:shadow-black/20 [animation-delay:100ms]">
        <div className="px-6 pt-6">
          <h2 className="font-heading text-lg font-medium text-foreground">
            Upcoming Evaluations
          </h2>
          <p className="text-xs text-muted-foreground">
            Evaluation sessions athletes have booked with you.
          </p>
        </div>
        <UpcomingSessionsCalendar />
      </div>
      )}
    </div>
  );
}
