"use client";

import { useEffect, useState } from "react";
import { formatCountdown } from "@/lib/admin/format";

/** Re-renders every second with the current time (for live countdowns). */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  return now;
}

/** Live "expires in 12m 03s" / "Expired" for a pending invite (invites last 1 hour). */
export function ExpiryLabel({ expiresAt, expired }: { expiresAt: string; expired: boolean }) {
  const now = useNow();
  const remaining = new Date(expiresAt).getTime() - now;

  if (expired || remaining <= 0) return <span className="text-destructive">Expired</span>;
  return <span className="tabular-nums">Expires in {formatCountdown(remaining)}</span>;
}
