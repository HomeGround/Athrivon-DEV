"use client";

import { useEffect, useState } from "react";
import { Notice } from "@/components/admin/notice";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { adminFetch, errorMessage } from "@/lib/admin/client";
import { formatDateTime } from "@/lib/admin/format";
import type { RequestLog, RequestLogDetail } from "@/lib/admin/types";
import { ChangeDiff, OperationBadge } from "./change-diff";

export type OpenRequest = { requestId: string | null; summary?: RequestLog };

type DetailState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; detail: RequestLogDetail };

function RequestFields({ request }: { request: RequestLog }) {
  const rows: [string, string | number | null][] = [
    ["Time", formatDateTime(request.occurredAt)],
    ["Request ID", request.requestId],
    ["Method", request.method],
    ["Path", request.path],
    ["Route", request.route],
    ["Status", request.statusCode],
    ["Duration", request.durationMs == null ? null : `${request.durationMs} ms`],
    ["Actor email", request.actorEmail],
    ["Actor user ID", request.actorUserId],
    ["Actor role", request.actorRole],
    ["Client", request.client],
    ["Origin", request.origin],
    ["IP", request.ip],
    ["User agent", request.userAgent],
    ["Error", request.errorMessage],
  ];

  return (
    <dl className="divide-y divide-border rounded-lg border border-border text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="grid grid-cols-[8rem_1fr] gap-3 px-3 py-1.5">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="font-mono text-xs break-all">{value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Right-hand drawer: one request and every data change it caused. */
export function RequestDetailDrawer({ target, onClose }: { target: OpenRequest | null; onClose: () => void }) {
  const requestId = target?.requestId ?? null;
  const [state, setState] = useState<DetailState>({ status: "loading" });

  useEffect(() => {
    if (!requestId) return;
    let cancelled = false;

    // Reset to "loading" for the newly opened request, then fetch it.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState({ status: "loading" });
    adminFetch<RequestLogDetail>(`/api/admin/logs/requests/${encodeURIComponent(requestId)}`)
      .then((detail) => !cancelled && setState({ status: "ready", detail }))
      .catch((caught: unknown) => !cancelled && setState({ status: "error", message: errorMessage(caught) }));

    return () => {
      cancelled = true;
    };
  }, [requestId]);

  // A request row without a request ID can't be looked up — show what the row itself has.
  const request =
    state.status === "ready" && requestId ? state.detail.request : (target?.summary ?? null);
  const changes = requestId && state.status === "ready" ? state.detail.changes : [];

  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="top-0 right-0 left-auto h-dvh max-h-none w-full max-w-2xl translate-x-0 translate-y-0 content-start rounded-none rounded-l-3xl sm:max-w-2xl"
      >
        <DialogHeader>
          <DialogTitle>Request details</DialogTitle>
          <DialogDescription className="font-mono text-xs break-all">{requestId ?? "No request ID"}</DialogDescription>
        </DialogHeader>

        {requestId && state.status === "loading" && (
          <p className="py-6 text-sm text-muted-foreground">Loading…</p>
        )}
        {requestId && state.status === "error" && <Notice variant="error">{state.message}</Notice>}

        {request && <RequestFields request={request} />}
        {requestId && state.status === "ready" && !request && (
          <Notice>No request record was found for this ID (it may be older than the request log).</Notice>
        )}

        {requestId && state.status === "ready" && (
          <section className="space-y-3">
            <h3 className="text-sm font-semibold">
              Data changes <span className="font-normal text-muted-foreground">({changes.length})</span>
            </h3>
            {changes.length === 0 && (
              <p className="text-sm text-muted-foreground">This request didn&apos;t change any data.</p>
            )}
            {changes.map((change) => (
              <div key={change.id} className="space-y-2 rounded-lg border border-border p-3">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <OperationBadge operation={change.operation} />
                  <span className="font-mono text-xs">{change.tableName}</span>
                  <span className="font-mono text-xs break-all text-muted-foreground">{change.rowId}</span>
                  <span className="ml-auto text-xs text-muted-foreground">{formatDateTime(change.occurredAt)}</span>
                </div>
                <ChangeDiff change={change} />
              </div>
            ))}
          </section>
        )}
      </DialogContent>
    </Dialog>
  );
}
