"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDateTime } from "@/lib/admin/format";
import type { ChangeLog } from "@/lib/admin/types";
import { ChangeDiff, OperationBadge } from "./change-diff";

/** A single data change with its before/after diff. */
export function ChangeDetailDialog({
  change,
  onClose,
  onOpenRequest,
}: {
  change: ChangeLog | null;
  onClose: () => void;
  onOpenRequest: (requestId: string) => void;
}) {
  return (
    <Dialog open={change !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        {change && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <OperationBadge operation={change.operation} />
                <span className="font-mono text-base">{change.tableName}</span>
              </DialogTitle>
              <DialogDescription className="font-mono text-xs break-all">
                Row {change.rowId ?? "—"} · {formatDateTime(change.occurredAt)} · tx {change.txId ?? "—"}
              </DialogDescription>
            </DialogHeader>
            <ChangeDiff change={change} />
            {change.requestId && (
              <div>
                <Button variant="outline" size="sm" onClick={() => onOpenRequest(change.requestId!)}>
                  View the request that caused this
                </Button>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
