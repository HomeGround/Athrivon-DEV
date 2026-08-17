"use client";

import moment from "moment";
import { useEffect, useRef, useState } from "react";
import { momentLocalizer, type View } from "react-big-calendar";
import ShadcnBigCalendar from "@/components/ui/shadcn-big-calendar/shadcn-big-calendar";
import { getMockEvaluationEvents } from "@/mocks/sessions";
import type { EvaluationEvent, EvaluationResult } from "./evaluation";
import { cn } from "@/lib/utils";
import { SessionDetailDialog } from "./session-detail-dialog";

const localizer = momentLocalizer(moment);

export function UpcomingSessionsCalendar() {
  const [events, setEvents] = useState<EvaluationEvent[]>(() => getMockEvaluationEvents());
  const [selectedEvent, setSelectedEvent] = useState<EvaluationEvent | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  // react-big-calendar's own internal (uncontrolled) view/date state doesn't
  // reliably trigger a re-render under React 19 — the toolbar buttons fire
  // their callbacks, but nothing visibly updates. Owning the state ourselves
  // and passing it back as controlled props sidesteps that entirely.
  const [view, setView] = useState<View>("week");
  const [date, setDate] = useState<Date>(new Date());
  const scrollRef = useRef<HTMLDivElement>(null);

  function handleCancelSession(id: string) {
    setEvents((current) => current.filter((event) => event.id !== id));
  }

  function handleRescheduleSession(id: string, start: Date, end: Date) {
    setEvents((current) =>
      current.map((event) =>
        event.id === id
          ? { ...event, start, end, status: "upcoming", evaluation: undefined }
          : event
      )
    );
  }

  // A no-show frees up its slot again — everything else still occupies it.
  function hasSlotConflict(start: Date, end: Date, excludeId: string) {
    return events.some(
      (event) =>
        event.id !== excludeId &&
        event.status !== "no-show" &&
        start < event.end &&
        end > event.start
    );
  }

  function handleMarkNoShow(id: string) {
    setEvents((current) =>
      current.map((event) => (event.id === id ? { ...event, status: "no-show" } : event))
    );
  }

  function handleCompleteEvaluation(id: string, result: EvaluationResult) {
    setEvents((current) =>
      current.map((event) =>
        event.id === id ? { ...event, status: "completed", evaluation: result } : event
      )
    );
  }

  // The toolbar shares the same horizontal scroll container as the grid
  // below it (mobile only, see min-w wrapper) — tapping a view button near
  // the right edge (e.g. "Agenda") scrolls that button into view, which also
  // drags the grid out of view. Snap back to the start on every view change
  // so the data itself is always what's visible right after switching.
  useEffect(() => {
    scrollRef.current?.scrollTo({ left: 0 });
  }, [view]);

  return (
    <div className="p-6">
      <p className="pb-3 text-xs text-muted-foreground lg:hidden">
        Swipe sideways to see the full calendar →
      </p>
      <div ref={scrollRef} className="overflow-x-auto">
        <div className="min-w-[760px]">
          <ShadcnBigCalendar
            localizer={localizer}
            events={events}
            view={view}
            onView={setView}
            date={date}
            onNavigate={setDate}
            views={["week", "day"]}
            style={{ height: 700 }}
            onSelectEvent={(event) => {
              setSelectedEvent(event);
              setDetailOpen(true);
            }}
            components={{
              event: ({ event }) => (
                <div className="flex h-full items-center justify-center text-center">
                  {event.athleteName}
                </div>
              ),
            }}
            eventPropGetter={(event) => {
              const status = event.status;
              // Back-to-back events are absolutely positioned with zero space
              // between them, so a shared background makes them read as one
              // merged pill. A shadow "ring" in the page's own background
              // color fakes a gap without touching RBC's time-based sizing.
              const gap = "shadow-[0_0_0_2px_var(--card)]";
              if (status === "completed") {
                const passed = event.evaluation?.passed;
                return {
                  className: cn(
                    gap,
                    passed
                      ? "!bg-emerald-600/60 !text-white !border !border-emerald-500/60"
                      : "!bg-destructive/70 !text-white !border !border-destructive/60"
                  ),
                };
              }
              if (status === "no-show") {
                return {
                  className: cn(gap, "!bg-neutral-600/60 !text-white !border !border-neutral-500/50"),
                };
              }
              return {
                className: cn(gap, "!bg-[#f4e9d3] !text-neutral-900 !border !border-[#e4d3ac]"),
              };
            }}
          />
        </div>
      </div>

      <SessionDetailDialog
        key={`${selectedEvent?.id ?? "none"}-${detailOpen}`}
        event={selectedEvent}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onCancelSession={handleCancelSession}
        onRescheduleSession={handleRescheduleSession}
        onMarkNoShow={handleMarkNoShow}
        onCompleteEvaluation={handleCompleteEvaluation}
        onCheckConflict={hasSlotConflict}
      />
    </div>
  );
}
