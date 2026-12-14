import { Badge } from "@/components/ui/badge";
import { formatValue } from "@/lib/admin/format";
import type { ChangeLog, ChangeOperation, JsonValue } from "@/lib/admin/types";
import { cn } from "@/lib/utils";

function asRecord(value: JsonValue | null): Record<string, JsonValue> {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

/** Columns to show: for UPDATEs only those that changed, otherwise every column present. */
function columnsFor(change: ChangeLog, oldValues: Record<string, JsonValue>, newValues: Record<string, JsonValue>) {
  if (change.operation === "UPDATE") {
    if (change.changedColumns?.length) return change.changedColumns;
    return Object.keys({ ...oldValues, ...newValues }).filter(
      (key) => JSON.stringify(oldValues[key]) !== JSON.stringify(newValues[key])
    );
  }
  return Object.keys(change.operation === "DELETE" ? oldValues : newValues);
}

const OPERATION_STYLES: Record<ChangeOperation, string> = {
  INSERT: "border-emerald-500/40 text-emerald-300",
  UPDATE: "border-amber-500/40 text-amber-300",
  DELETE: "border-destructive/40 text-destructive",
};

export function OperationBadge({ operation }: { operation: ChangeOperation }) {
  return (
    <Badge variant="outline" className={OPERATION_STYLES[operation]}>
      {operation}
    </Badge>
  );
}

/** Readable column-by-column old -> new view of a row change. */
export function ChangeDiff({ change }: { change: ChangeLog }) {
  const oldValues = asRecord(change.oldValues);
  const newValues = asRecord(change.newValues);
  const columns = columnsFor(change, oldValues, newValues);

  if (columns.length === 0) {
    return <p className="text-sm text-muted-foreground">No column values were recorded for this change.</p>;
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-left text-xs">
        <thead className="bg-muted/40 text-muted-foreground uppercase">
          <tr>
            <th className="px-2 py-1.5 font-medium">Column</th>
            <th className="px-2 py-1.5 font-medium">Before</th>
            <th className="px-2 py-1.5 font-medium">After</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border font-mono">
          {columns.map((column) => {
            const hasOld = column in oldValues;
            const hasNew = column in newValues;
            return (
              <tr key={column}>
                <td className="px-2 py-1.5 align-top font-sans font-medium">{column}</td>
                <td className={cn("px-2 py-1.5 align-top break-all whitespace-pre-wrap", hasOld && change.operation !== "INSERT" && "text-destructive")}>
                  {hasOld ? formatValue(oldValues[column]) : "—"}
                </td>
                <td className={cn("px-2 py-1.5 align-top break-all whitespace-pre-wrap", hasNew && change.operation !== "DELETE" && "text-emerald-300")}>
                  {hasNew ? formatValue(newValues[column]) : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
