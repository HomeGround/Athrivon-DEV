import type { Column } from "@/components/admin/data-table";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, formatValue } from "@/lib/admin/format";
import type { AuthLog, ChangeLog, RequestLog } from "@/lib/admin/types";
import { cn } from "@/lib/utils";
import { OperationBadge } from "./change-diff";
import type { FilterField } from "./log-filters";

const text = (name: string, label: string, placeholder?: string): FilterField => ({
  name,
  label,
  kind: "text",
  placeholder,
});

const COMMON_FILTERS: FilterField[] = [
  { name: "from", label: "From", kind: "date" },
  { name: "to", label: "To", kind: "date" },
  text("actorUserId", "Actor user ID"),
  text("requestId", "Request ID"),
];

export const REQUEST_FILTERS: FilterField[] = [
  ...COMMON_FILTERS,
  { name: "method", label: "Method", kind: "select", options: ["GET", "POST", "PUT", "PATCH", "DELETE"] },
  text("statusCode", "Status code", "e.g. 500"),
  text("path", "Path contains", "/api/…"),
  text("client", "Client", "admin-web"),
];

export const CHANGE_FILTERS: FilterField[] = [
  ...COMMON_FILTERS,
  text("table", "Table"),
  text("rowId", "Row ID"),
  { name: "operation", label: "Operation", kind: "select", options: ["INSERT", "UPDATE", "DELETE"] },
];

export const AUTH_FILTERS: FilterField[] = [...COMMON_FILTERS, text("event", "Event"), text("email", "Email")];

const mono = "font-mono text-xs";
const timeColumn = <T extends { occurredAt: string }>(): Column<T> => ({
  key: "time",
  header: "Time",
  className: "whitespace-nowrap",
  cell: (row) => formatDateTime(row.occurredAt),
});

function statusClass(status: number): string {
  if (status >= 500) return "text-destructive";
  if (status >= 400) return "text-amber-300";
  return "text-emerald-300";
}

export const requestColumns: Column<RequestLog>[] = [
  timeColumn<RequestLog>(),
  { key: "method", header: "Method", cell: (row) => <Badge variant="outline">{row.method}</Badge> },
  {
    key: "path",
    header: "Path",
    className: "max-w-xs",
    cell: (row) => (
      <span className={cn(mono, "break-all")} title={row.route ?? undefined}>
        {row.path}
      </span>
    ),
  },
  {
    key: "status",
    header: "Status",
    cell: (row) => <span className={cn("font-medium tabular-nums", statusClass(row.statusCode))}>{row.statusCode}</span>,
  },
  {
    key: "duration",
    header: "Duration",
    className: "whitespace-nowrap tabular-nums",
    cell: (row) => (row.durationMs == null ? "—" : `${row.durationMs} ms`),
  },
  {
    key: "actor",
    header: "Actor",
    cell: (row) => (
      <div>
        <p>{row.actorEmail ?? row.actorUserId ?? "—"}</p>
        {row.actorRole && <p className="text-xs text-muted-foreground">{row.actorRole}</p>}
      </div>
    ),
  },
  { key: "client", header: "Client", cell: (row) => row.client ?? "—" },
  { key: "ip", header: "IP", cell: (row) => <span className={mono}>{row.ip ?? "—"}</span> },
];

/** Changes table; `onOpenRequest` makes the request ID cell a link to the request drawer. */
export function changeColumns(onOpenRequest: (requestId: string) => void): Column<ChangeLog>[] {
  return [
    timeColumn<ChangeLog>(),
    { key: "table", header: "Table", cell: (row) => <span className={mono}>{row.tableName}</span> },
    { key: "operation", header: "Operation", cell: (row) => <OperationBadge operation={row.operation} /> },
    { key: "rowId", header: "Row ID", className: "max-w-40", cell: (row) => <span className={cn(mono, "break-all")}>{row.rowId ?? "—"}</span> },
    {
      key: "columns",
      header: "Changed columns",
      cell: (row) => (row.changedColumns?.length ? row.changedColumns.join(", ") : "—"),
    },
    { key: "actor", header: "Actor", cell: (row) => <span className={cn(mono, "break-all")}>{row.actorUserId ?? row.dbRole ?? "—"}</span> },
    {
      key: "request",
      header: "Request",
      cell: (row) =>
        row.requestId ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onOpenRequest(row.requestId!);
            }}
            className={cn(mono, "max-w-32 truncate text-left underline underline-offset-2 hover:text-foreground")}
            title={row.requestId}
          >
            {row.requestId.slice(0, 8)}…
          </button>
        ) : (
          "—"
        ),
    },
  ];
}

export const authColumns: Column<AuthLog>[] = [
  timeColumn<AuthLog>(),
  { key: "event", header: "Event", cell: (row) => <span className={mono}>{row.event}</span> },
  {
    key: "result",
    header: "Result",
    cell: (row) =>
      row.success ? (
        <span className="text-emerald-300">Success</span>
      ) : (
        <span className="text-destructive">Failed</span>
      ),
  },
  { key: "email", header: "Email", cell: (row) => row.email ?? row.userId ?? "—" },
  { key: "ip", header: "IP", cell: (row) => <span className={mono}>{row.ip ?? "—"}</span> },
  { key: "source", header: "Source", cell: (row) => [row.source, row.sourceRef].filter(Boolean).join(" · ") || "—" },
  {
    key: "details",
    header: "Details",
    className: "max-w-xs",
    cell: (row) => {
      const details = row.details && typeof row.details === "object" && Object.keys(row.details).length === 0 ? null : row.details;
      return details == null ? (
        "—"
      ) : (
        <span className={cn(mono, "line-clamp-2 break-all")} title={formatValue(details)}>
          {formatValue(details)}
        </span>
      );
    },
  },
];
