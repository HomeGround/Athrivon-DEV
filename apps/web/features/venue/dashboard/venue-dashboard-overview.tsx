"use client";

import { CalendarCheck, CircleCheck, IndianRupee, Wrench, type LucideIcon } from "lucide-react";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  type TooltipContentProps,
  type XAxisTickContentProps,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

// Mock data — there's no booking/session system yet (see the pending
// relations note), so every figure here is a placeholder until that's
// built and this gets wired to real queries.
const SPORT_COLORS: Record<string, string> = {
  Badminton: "#3b82f6",
  Swimming: "#22c55e",
  Tennis: "#f59e0b",
};

interface CourtRevenue {
  court: string;
  sport: string;
  revenue: number;
  bookings: number;
}

const COURT_REVENUE: CourtRevenue[] = [
  { court: "Court 1", sport: "Badminton", revenue: 84500, bookings: 142 },
  { court: "Court 2", sport: "Badminton", revenue: 67200, bookings: 118 },
  { court: "Court 3", sport: "Badminton", revenue: 58900, bookings: 101 },
  { court: "Pool Lane 1", sport: "Swimming", revenue: 49300, bookings: 88 },
  { court: "Pool Lane 2", sport: "Swimming", revenue: 52600, bookings: 94 },
  { court: "Pool Lane 3", sport: "Swimming", revenue: 41800, bookings: 76 },
  { court: "Tennis Court A", sport: "Tennis", revenue: 73400, bookings: 96 },
  { court: "Tennis Court B", sport: "Tennis", revenue: 61500, bookings: 82 },
];

const UPCOMING_SESSIONS = { total: 3, bySport: { Badminton: 2, Swimming: 1 } };
const COMPLETED_SESSIONS = { total: 12, bySport: { Badminton: 7, Swimming: 5 } };
const COURT_ISSUES = 0;

function formatInr(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function revenueBySport(rows: CourtRevenue[]) {
  const totals = new Map<string, number>();
  for (const row of rows) {
    totals.set(row.sport, (totals.get(row.sport) ?? 0) + row.revenue);
  }
  return [...totals.entries()];
}

function StatCard({
  icon: Icon,
  iconClassName,
  label,
  value,
  breakdown,
}: {
  icon: LucideIcon;
  iconClassName: string;
  label: string;
  value: number;
  breakdown?: Record<string, number>;
}) {
  return (
    <div className="rounded-3xl bg-card p-6 ring-1 ring-foreground/10">
      <div className="flex items-center gap-3">
        <div className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl", iconClassName)}>
          <Icon className="size-5" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold text-foreground">{value}</p>
        </div>
      </div>
      {breakdown && (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-foreground/10 pt-4">
          {Object.entries(breakdown).map(([sport, count]) => (
            <Badge key={sport} variant="secondary">
              {sport} <span className="ml-1 font-semibold">{count}</span>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

function RotatedTick({ x, y, payload }: XAxisTickContentProps) {
  return (
    <text
      x={x}
      y={y}
      dy={14}
      textAnchor="end"
      transform={`rotate(-20, ${x}, ${y})`}
      className="fill-muted-foreground text-[11px]"
    >
      {String(payload.value)}
    </text>
  );
}

function RevenueTooltip({ active, payload }: TooltipContentProps) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload as CourtRevenue;
  return (
    <div className="rounded-xl bg-popover px-4 py-3 text-sm shadow-lg ring-1 ring-foreground/10">
      <p className="font-semibold text-foreground">{row.court}</p>
      <p className="mt-1 text-muted-foreground">
        {row.sport} : {formatInr(row.revenue)} · {row.bookings} bookings
      </p>
    </div>
  );
}

export function VenueDashboardOverview({
  fullName,
  email,
}: {
  fullName: string;
  email: string;
}) {
  const totalRevenue = COURT_REVENUE.reduce((sum, row) => sum + row.revenue, 0);
  const sportTotals = revenueBySport(COURT_REVENUE);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 pb-16">
      <div className="space-y-1.5">
        <h1 className="font-heading text-3xl font-bold uppercase tracking-wide text-foreground sm:text-4xl">
          Welcome, {fullName}
        </h1>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Badge>Facility</Badge>
          {email}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
        <StatCard
          icon={CalendarCheck}
          iconClassName="bg-blue-500/15 text-blue-400"
          label="Upcoming Sessions"
          value={UPCOMING_SESSIONS.total}
          breakdown={UPCOMING_SESSIONS.bySport}
        />
        <StatCard
          icon={CircleCheck}
          iconClassName="bg-green-500/15 text-green-400"
          label="Completed Sessions"
          value={COMPLETED_SESSIONS.total}
          breakdown={COMPLETED_SESSIONS.bySport}
        />
        <StatCard
          icon={Wrench}
          iconClassName="bg-amber-700/20 text-amber-500"
          label="Court Issues"
          value={COURT_ISSUES}
        />
      </div>

      <div className="rounded-3xl bg-card p-6 ring-1 ring-foreground/10 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <IndianRupee className="size-5" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Court Rental Income</p>
              <p className="text-2xl font-bold text-foreground">{formatInr(totalRevenue)}</p>
              <p className="text-xs text-muted-foreground">
                across {COURT_REVENUE.length} courts · all sports
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-4">
            {sportTotals.map(([sport, revenue]) => (
              <div key={sport} className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <span
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: SPORT_COLORS[sport] }}
                />
                {sport} <span className="font-semibold text-foreground">{formatInr(revenue)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={COURT_REVENUE} margin={{ top: 8, right: 8, bottom: 24, left: 8 }}>
              <XAxis
                dataKey="court"
                axisLine={false}
                tickLine={false}
                interval={0}
                height={50}
                tick={RotatedTick}
              />
              <Tooltip content={RevenueTooltip} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
              <Bar dataKey="revenue" radius={[6, 6, 0, 0]} maxBarSize={56}>
                {COURT_REVENUE.map((row) => (
                  <Cell key={row.court} fill={SPORT_COLORS[row.sport]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
