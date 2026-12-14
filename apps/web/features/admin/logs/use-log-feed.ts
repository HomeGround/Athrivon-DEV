"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { adminFetch, errorMessage } from "@/lib/admin/client";
import type { LogPage } from "@/lib/admin/types";

const PAGE_SIZE = 50;

type FeedState<T> = {
  items: T[];
  nextCursor: string | null;
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
};

/** Filter values as typed in the UI: dates are `YYYY-MM-DD`, everything else is passed through. */
export type LogFilterValues = Record<string, string>;

/** Turns UI filter values into API query params (dates become full-day ISO ranges, blanks are dropped). */
export function buildLogQuery(filters: LogFilterValues): string {
  const params = new URLSearchParams({ limit: String(PAGE_SIZE) });

  for (const [name, raw] of Object.entries(filters)) {
    const value = raw.trim();
    if (!value) continue;

    if (name === "from") params.set(name, new Date(`${value}T00:00:00`).toISOString());
    else if (name === "to") params.set(name, new Date(`${value}T23:59:59.999`).toISOString());
    else params.set(name, value);
  }

  return params.toString();
}

/**
 * Cursor-paginated, newest-first log feed. Reloads from scratch whenever
 * `endpoint` or `query` changes; `loadMore` appends the next page. Stale
 * responses (from an earlier filter) are discarded.
 */
export function useLogFeed<T>(endpoint: string, query: string) {
  const [state, setState] = useState<FeedState<T>>({
    items: [],
    nextCursor: null,
    loading: true,
    loadingMore: false,
    error: null,
  });
  const latestRequest = useRef(0);

  const fetchPage = useCallback(
    async (cursor: string | null) => {
      const requestNumber = ++latestRequest.current;
      setState((previous) =>
        cursor
          ? { ...previous, loadingMore: true, error: null }
          : { items: [], nextCursor: null, loading: true, loadingMore: false, error: null }
      );

      try {
        const params = new URLSearchParams(query);
        if (cursor) params.set("cursor", cursor);
        const page = await adminFetch<LogPage<T>>(`${endpoint}?${params.toString()}`);
        if (requestNumber !== latestRequest.current) return;

        setState((previous) => ({
          items: cursor ? [...previous.items, ...page.items] : page.items,
          nextCursor: page.nextCursor,
          loading: false,
          loadingMore: false,
          error: null,
        }));
      } catch (caught) {
        if (requestNumber !== latestRequest.current) return;
        setState((previous) => ({ ...previous, loading: false, loadingMore: false, error: errorMessage(caught) }));
      }
    },
    [endpoint, query]
  );

  useEffect(() => {
    // Reload when the filters change.
    void fetchPage(null);
  }, [fetchPage]);

  return {
    ...state,
    reload: () => void fetchPage(null),
    loadMore: () => {
      if (state.nextCursor) void fetchPage(state.nextCursor);
    },
  };
}
