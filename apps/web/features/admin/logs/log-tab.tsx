"use client";

import { useMemo, useState } from "react";
import { DataTable, type Column } from "@/components/admin/data-table";
import { Notice } from "@/components/admin/notice";
import { Button } from "@/components/ui/button";
import { LogFilters, type FilterField } from "./log-filters";
import { buildLogQuery, useLogFeed, type LogFilterValues } from "./use-log-feed";

/** One log feed: filter bar, table, and "Load more" (append-only data — no editing here). */
export function LogTab<T>({
  endpoint,
  fields,
  columns,
  rowKey,
  onRowClick,
  emptyMessage,
}: {
  endpoint: string;
  fields: FilterField[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  emptyMessage: string;
}) {
  const [filters, setFilters] = useState<LogFilterValues>({});
  const query = useMemo(() => buildLogQuery(filters), [filters]);
  const feed = useLogFeed<T>(endpoint, query);

  return (
    <div>
      <LogFilters fields={fields} applied={filters} onApply={setFilters} />

      <DataTable
        columns={columns}
        rows={feed.items}
        rowKey={rowKey}
        onRowClick={onRowClick}
        loading={feed.loading}
        error={feed.items.length === 0 ? feed.error : null}
        onRetry={feed.reload}
        emptyMessage={emptyMessage}
      />

      {feed.items.length > 0 && feed.error && <Notice variant="error" className="mt-3">{feed.error}</Notice>}

      {feed.nextCursor && (
        <div className="mt-4 flex justify-center">
          <Button variant="outline" onClick={feed.loadMore} disabled={feed.loadingMore}>
            {feed.loadingMore ? "Loading…" : "Load more"}
          </Button>
        </div>
      )}
    </div>
  );
}
