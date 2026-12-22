/** Session statuses that occupy the calendar and count toward the purchase. */
export const LIVE_SESSION_STATUSES = [
  "BOOKED",
  "COMPLETED",
  "NO_SHOW",
] as const;

export const SESSION_CANCEL_NOTICE_HOURS_DEFAULT = 24;
export const PAYMENT_WINDOW_MINUTES_DEFAULT = 30;
