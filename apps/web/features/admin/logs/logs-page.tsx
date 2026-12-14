"use client";

import { useMemo, useState } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { cn } from "@/lib/utils";
import type { AuthLog, ChangeLog, RequestLog } from "@/lib/admin/types";
import { ChangeDetailDialog } from "./change-detail-dialog";
import {
  AUTH_FILTERS,
  CHANGE_FILTERS,
  REQUEST_FILTERS,
  authColumns,
  changeColumns,
  requestColumns,
} from "./log-columns";
import { LogTab } from "./log-tab";
import { RequestDetailDrawer, type OpenRequest } from "./request-detail-drawer";

type TabKey = "requests" | "changes" | "auth";

const TABS: { key: TabKey; label: string }[] = [
  { key: "requests", label: "Requests" },
  { key: "changes", label: "Data changes" },
  { key: "auth", label: "Security" },
];

/** Read-only, append-only platform logs: requests, data changes and security events. */
export function LogsPage() {
  const [tab, setTab] = useState<TabKey>("requests");
  const [openRequest, setOpenRequest] = useState<OpenRequest | null>(null);
  const [openChange, setOpenChange] = useState<ChangeLog | null>(null);

  const changeTableColumns = useMemo(
    () => changeColumns((requestId) => setOpenRequest({ requestId })),
    []
  );

  return (
    <>
      <PageHeader title="Logs" description="Append-only record of API requests, data changes and security events (newest first)." />

      <div role="tablist" aria-label="Log type" className="mb-5 inline-flex rounded-full border border-border p-1">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              tab === key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "requests" && (
        <LogTab<RequestLog>
          endpoint="/api/admin/logs/requests"
          fields={REQUEST_FILTERS}
          columns={requestColumns}
          rowKey={(row) => row.id}
          onRowClick={(row) => setOpenRequest({ requestId: row.requestId, summary: row })}
          emptyMessage="No requests match these filters."
        />
      )}
      {tab === "changes" && (
        <LogTab<ChangeLog>
          endpoint="/api/admin/logs/changes"
          fields={CHANGE_FILTERS}
          columns={changeTableColumns}
          rowKey={(row) => row.id}
          onRowClick={setOpenChange}
          emptyMessage="No data changes match these filters."
        />
      )}
      {tab === "auth" && (
        <LogTab<AuthLog>
          endpoint="/api/admin/logs/auth"
          fields={AUTH_FILTERS}
          columns={authColumns}
          rowKey={(row) => row.id}
          emptyMessage="No security events match these filters."
        />
      )}

      <RequestDetailDrawer target={openRequest} onClose={() => setOpenRequest(null)} />
      <ChangeDetailDialog
        change={openChange}
        onClose={() => setOpenChange(null)}
        onOpenRequest={(requestId) => {
          setOpenChange(null);
          setOpenRequest({ requestId });
        }}
      />
    </>
  );
}
