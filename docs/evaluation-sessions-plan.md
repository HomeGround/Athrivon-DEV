# Evaluation Sessions — Planning Doc

Status: **planning only, not built yet**. This document is the reference for
when we do build it, so implementation should follow it (or an explicitly
updated version of it) rather than improvising the schema/UX again from
scratch.

## 1. What this feature is

Coaches can mark themselves available for **evaluation sessions** — a
one-time, per-sport trial/assessment slot, distinct from ongoing paid
training. Athletes will (in a later phase) be able to find a coach's open
evaluation slots and book one, at a venue and time the coach has made
available for that specific sport.

A coach may teach multiple sports, and may run sessions at multiple venues
(including gated communities), with a different weekly schedule per
sport/venue combination.

## 2. The core design problem, and how it's solved

The scheduling question that shapes everything else: **a coach sets a
recurring weekly availability pattern, a student books a slot from it, and
then the coach's real-life schedule changes.** Editing the weekly pattern
can't be allowed to silently break or move a booking someone already holds.

**Resolution: separate the recurring *pattern* from the concrete, dated
*slot* a booking actually attaches to.**

- **`AvailabilityRule`** — the weekly template. "Every Monday, 5–6pm,
  Badminton, at Ace Sports Arena." This is what the coach edits when their
  general schedule changes.
- **`EvaluationSlot`** — a concrete, dated instance generated from a rule
  (e.g. "Monday Aug 18, 5–6pm"). **Bookings attach to slots, never to
  rules.**

Because of that split:

- Editing or deactivating a rule only affects **future, not-yet-generated**
  slots, and **future, unbooked, already-generated** slots. It cannot touch
  a slot that already has a booking.
- A slot with a booking is **protected**: the coach cannot silently
  edit/delete it. Cancelling it is a distinct, explicit action (separate
  from routine template editing), because it has a real consequence for
  someone else.
- No auto-reschedule logic is needed anywhere. Nothing ever moves a booked
  slot out from under a student.

This is more precise than a blanket "can't edit within N days" rule (which
was the original idea) — it protects *what's actually booked*, not a fixed
window of time. An empty slot tomorrow is still freely editable; a booked
slot three weeks out is not, regardless of how far out it is.

Two additional, standard guardrails on top of this:

- **Booking horizon**: slots are only generated/bookable some rolling
  window into the future (proposed default: **14 days**). Keeps slot
  generation bounded instead of materializing forever.
- **Minimum notice**: athletes can't book a slot starting within the next
  **12–24 hours** (exact number TBD), so a coach isn't blindsided by a
  booking minutes before it starts.

## 3. Confirmed decisions (from planning discussion)

- Slots are **sport + venue specific** — each availability rule/slot is
  tied to exactly one `CoachSport` and one venue, since a coach's schedule
  genuinely differs per sport and per location.
- Evaluation sessions are a **distinct session type** from regular training
  — not just a label on the same booking mechanism.
- Fixed **1-hour** slot duration (from the original ask: "1hr time
  frames"). No variable-length slots in v1.
- **Pricing stays flexible/optional** — not fixed at design time. Modeled
  as a nullable price field (see schema), settable per rule and
  overridable per slot, defaulting to unset/free. Whether and how pricing
  actually gets turned on is a later decision, not blocking the schema.
- **Booking limit**: an athlete may book **one evaluation session per sport
  per coach** (not one per coach overall — different sports are genuinely
  different assessments).
- **Phased build**: this task covers the **coach side only** — venues,
  weekly availability, and viewing/cancelling booked sessions, fully
  DB-backed. The **athlete-facing discovery + booking flow is a separate,
  later task**. The schema below is designed so that later phase is purely
  additive (new endpoints/UI against `EvaluationSlot`/`EvaluationBooking`),
  not a schema rework.

## 4. Data model

Four new tables, hanging off the existing `CoachProfile` / `CoachSport` /
`User` models (see `apps/api/prisma/schema.prisma` for those).

### `CoachVenue`

A coach's own list of places they operate from. Real "venue account"
entities don't exist yet in the schema (there's a `VENUE` signup role, but
no profile table for it) — rather than blocking this feature on building
out that whole other side of the marketplace, the coach maintains their own
venue list, the same pattern already used for `CoachExperience`
(free-text organization). This can link up to real venue accounts later
without changing this table's shape for consumers.

```prisma
model CoachVenue {
  id             String       @id @default(cuid())
  coachProfileId String       @map("coach_profile_id")
  coachProfile   CoachProfile @relation(fields: [coachProfileId], references: [id], onDelete: Cascade)
  name           String
  address        String?
  createdAt      DateTime     @default(now()) @map("created_at")
  updatedAt      DateTime     @updatedAt @map("updated_at")

  availabilityRules AvailabilityRule[]
  evaluationSlots   EvaluationSlot[]

  @@map("coach_venues")
}
```

### `AvailabilityRule`

The weekly recurring template. One row = one hour-long weekly slot for one
sport at one venue.

```prisma
model AvailabilityRule {
  id             String       @id @default(cuid())
  coachProfileId String       @map("coach_profile_id")
  coachProfile   CoachProfile @relation(fields: [coachProfileId], references: [id], onDelete: Cascade)
  coachSportId   String       @map("coach_sport_id")
  coachSport     CoachSport   @relation(fields: [coachSportId], references: [id], onDelete: Cascade)
  coachVenueId   String       @map("coach_venue_id")
  coachVenue     CoachVenue   @relation(fields: [coachVenueId], references: [id], onDelete: Cascade)

  dayOfWeek      Int          @map("day_of_week") // 0=Sunday .. 6=Saturday
  startTime      String       @map("start_time")  // "17:00", 24h — fixed 60min duration
  price          Int?         // null = free/unset
  isActive       Boolean      @default(true) @map("is_active")

  createdAt      DateTime     @default(now()) @map("created_at")
  updatedAt      DateTime     @updatedAt @map("updated_at")

  slots EvaluationSlot[]

  @@unique([coachProfileId, coachSportId, coachVenueId, dayOfWeek, startTime])
  @@map("availability_rules")
}
```

### `EvaluationSlot`

A concrete, dated, bookable instance — either generated from a rule, or
added by the coach as a one-off (`availabilityRuleId` nullable).

```prisma
enum EvaluationSlotStatus {
  OPEN      @map("open")
  BOOKED    @map("booked")
  CANCELLED @map("cancelled")
  BLOCKED   @map("blocked") // coach manually blocked this date/time (e.g. holiday)
}

model EvaluationSlot {
  id                 String            @id @default(cuid())
  coachProfileId     String            @map("coach_profile_id")
  coachProfile       CoachProfile      @relation(fields: [coachProfileId], references: [id], onDelete: Cascade)
  coachSportId       String            @map("coach_sport_id")
  coachSport         CoachSport        @relation(fields: [coachSportId], references: [id], onDelete: Cascade)
  coachVenueId       String            @map("coach_venue_id")
  coachVenue         CoachVenue        @relation(fields: [coachVenueId], references: [id], onDelete: Cascade)
  availabilityRuleId String?           @map("availability_rule_id")
  availabilityRule   AvailabilityRule? @relation(fields: [availabilityRuleId], references: [id], onDelete: SetNull)

  date               DateTime          @db.Date @map("date")
  startTime          String            @map("start_time")
  endTime            String            @map("end_time")
  price              Int?
  status             EvaluationSlotStatus @default(OPEN)

  createdAt          DateTime          @default(now()) @map("created_at")
  updatedAt          DateTime          @updatedAt @map("updated_at")

  booking EvaluationBooking?

  @@unique([coachProfileId, coachVenueId, date, startTime])
  @@map("evaluation_slots")
}
```

### `EvaluationBooking`

The athlete's claim on a slot. Schema built now; creation endpoint/UI is
Phase 2 (athlete side). `coachSportId` is denormalized from the slot
specifically so the "one evaluation per sport per coach" rule can be a real
DB constraint, not just an app-level check.

```prisma
enum EvaluationBookingStatus {
  CONFIRMED @map("confirmed")
  CANCELLED @map("cancelled")
  COMPLETED @map("completed")
}

model EvaluationBooking {
  id               String                  @id @default(cuid())
  evaluationSlotId String                  @unique @map("evaluation_slot_id")
  evaluationSlot   EvaluationSlot          @relation(fields: [evaluationSlotId], references: [id], onDelete: Cascade)
  athleteUserId    String                  @map("athlete_user_id")
  athlete          User                    @relation(fields: [athleteUserId], references: [id], onDelete: Cascade)
  coachSportId     String                  @map("coach_sport_id") // denormalized from slot, for the unique constraint below
  status           EvaluationBookingStatus @default(CONFIRMED)
  note             String?

  createdAt        DateTime                @default(now()) @map("created_at")
  updatedAt        DateTime                @updatedAt @map("updated_at")

  @@unique([athleteUserId, coachSportId], map: "one_evaluation_per_sport_per_coach")
  @@map("evaluation_bookings")
}
```

Note: the unique constraint above is a blunt instrument — it prevents a
*second row ever existing*, including after cancellation. If "one attempt
ever, even after a cancelled booking" isn't actually the intent, we'll need
a partial/filtered unique index (Postgres supports this) that only applies
to non-cancelled rows, so a cancelled evaluation frees up a retry. Worth
deciding explicitly when we build this, not assumed either way here.

### New relations on existing models

- `CoachProfile` gains: `venues CoachVenue[]`, `availabilityRules
  AvailabilityRule[]`, `evaluationSlots EvaluationSlot[]`.
- `CoachSport` gains: `availabilityRules AvailabilityRule[]`,
  `evaluationSlots EvaluationSlot[]`.
- `User` gains: `evaluationBookings EvaluationBooking[]`.

## 5. Slot materialization (turning rules into bookable dates)

No cron/job infrastructure exists in this app yet, so v1 should generate
slots **lazily**, not via a background scheduler:

- Whenever the coach opens "My Sessions," the API ensures `EvaluationSlot`
  rows exist for every active `AvailabilityRule`, for every matching
  weekday within the booking horizon (14 days), that don't already have a
  slot row for that date. Missing ones get created as `OPEN`.
- Same lazy generation would run on the athlete-facing side in Phase 2,
  before showing a coach's open slots.
- If a rule is deactivated/deleted, any `OPEN` (unbooked) future slots tied
  to it get deleted along with it. `BOOKED` slots are detached (rule
  reference nulled via `onDelete: SetNull`) but otherwise untouched — the
  booking survives independent of the rule that originally generated it.

## 6. Coach-side UI

**One nav item** — "My Sessions" (name open to change) — added to the
existing coach dropdown next to Dashboard / My Students / My Profile / My
Journeys.

One page, two zones (this satisfies "make it a single thing" rather than
splitting availability-setting and bookings-viewing into separate pages):

1. **Weekly availability grid** (top) — Mon–Sun columns, hourly rows. This
   *is* the rule editor:
   - Empty cell → click → pick sport (from the coach's existing
     `CoachSport` list) + venue (from `CoachVenue`, with an inline "add a
     new venue" option right there rather than a separate profile
     section) → optional price → save. Creates/activates an
     `AvailabilityRule`, rendered as a labeled block ("Badminton @ Ace
     Arena").
   - Filled cell → click → edit or remove the rule. Removing asks for
     confirmation only if it has upcoming *booked* slots (should be rare
     given the protection above, but worth surfacing rather than silently
     dropping a heads-up).
2. **Upcoming sessions list** (below) — confirmed bookings sorted by date:
   athlete name, sport, venue, date/time, cancel action. Will be empty
   until Phase 2 ships the athlete booking flow, but the coach-side
   list/cancel UI is fully functional from day one.

Venues aren't a separate top-level profile section — they're managed
inline from this page, colocated with where they're actually used (picking
a venue while defining a rule).

## 7. Open questions to settle before/at build time

1. **Cancellation semantics** — does cancelling a booked slot (from either
   side, once Phase 2 exists) need to notify the other party? Out of scope
   for Phase 1 since there's no athlete side yet, but worth deciding
   before Phase 2.
2. **Booking auto-confirm vs coach approval** — this doc assumes a booking
   is immediately `CONFIRMED` (the coach already declared the slot open,
   so no approval step), matching a Calendly-style model rather than a
   request/accept flow. Flag if that's wrong.
3. **The unique-constraint-after-cancellation question** raised in §4 —
   does a cancelled evaluation free up a retry, or is it truly one
   lifetime attempt per sport per coach?
4. **Minimum notice window** — proposing 12–24h, needs a concrete number.
5. **Nav label** — "My Sessions" vs "Calendar" vs something else.

## 8. Flow diagram

Swimlanes: **Coach**, **System**, **Athlete** (the athlete lane is Phase 2,
included here to show where it plugs into the coach-side flow this task
builds).

```plantuml
@startuml evaluation-sessions-flow
title Evaluation Sessions — end-to-end flow

|Coach|
start
:Add/edit a weekly AvailabilityRule
(sport + venue + day + hour);

|System|
:On "My Sessions" load, materialize
EvaluationSlots for every active rule,
for each matching weekday within the
14-day booking horizon;
note right
  Only creates a slot if one doesn't
  already exist for that rule + date.
  New slots start as OPEN.
end note

|Athlete (Phase 2)|
:Browse this coach's OPEN slots
for a given sport;
if (Athlete already holds a\nCONFIRMED booking for\nthis sport with this coach?) then (yes)
  :Booking blocked
  (one evaluation per sport per coach);
  stop
else (no)
  :Pick an open slot and book it;
endif

|System|
:Create EvaluationBooking
(status = CONFIRMED);
:EvaluationSlot.status = BOOKED;

|Coach|
:Later, edit or deactivate
the AvailabilityRule;

|System|
if (Does the affected slot\nalready have a booking?) then (yes — BOOKED)
  :Leave the slot and its booking
  untouched;
  :Detach the rule reference only
  (availabilityRuleId set to null);
else (no — still OPEN)
  :Delete the future, unbooked slot;
endif

|Coach|
:Explicitly cancel a booked slot
(separate action from editing the rule);

|System|
:EvaluationSlot.status = CANCELLED;
:EvaluationBooking.status = CANCELLED;
stop
@enduml
```

The branch in the middle — "does the affected slot already have a
booking?" — is the whole point of the §2 design: a rule edit can only ever
take the "still OPEN" path automatically. Touching a booked slot always
requires the coach's separate, explicit cancel action at the bottom, never
a side effect of editing their weekly template.

## 9. Explicitly deferred (Phase 2+)

- Athlete-facing discovery of a coach's open evaluation slots and the
  booking UI itself.
- Any notification system (email/SMS/in-app) around booking, cancellation,
  or reminders.
- Payment collection for priced evaluation sessions (pricing is modeled
  now; actually charging for it is not).
- Recurring/ongoing training-session booking (this doc is scoped to
  evaluation sessions only, per the original ask).
