/** Response shapes of the admin API (`/api/admin/*`). */

export type AdminMfaNext = "enroll" | "verify" | "none";

export type AdminMe = {
  id: string;
  email: string;
  fullName: string;
  isRootAdmin: boolean;
  mfa: {
    required: boolean;
    enrolled: boolean;
    verified: boolean;
    next: AdminMfaNext;
  };
};

export type AdminUser = {
  id: string;
  email: string;
  fullName: string;
  isRootAdmin: boolean;
  deactivatedAt: string | null;
  createdAt: string;
  invitedBy: { fullName: string; email: string } | null;
};

export type InviteStatus = "PENDING" | "ACCEPTED" | "REVOKED";

export type AdminInvite = {
  id: string;
  email: string;
  status: InviteStatus;
  expired: boolean;
  expiresAt: string;
  lastSentAt: string | null;
  sendCount: number;
  /** Only present on create/resend: false when the invite email could not be sent. */
  emailSent?: boolean;
  createdAt?: string;
};

export type InvitePreview = { email: string; expiresAt: string };

export type LogPage<T> = { items: T[]; nextCursor: string | null };

export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

export type RequestLog = {
  id: string;
  occurredAt: string;
  requestId: string | null;
  actorUserId: string | null;
  actorEmail: string | null;
  actorRole: string | null;
  ip: string | null;
  userAgent: string | null;
  client: string | null;
  origin: string | null;
  method: string;
  path: string;
  route: string | null;
  statusCode: number;
  durationMs: number | null;
  errorMessage: string | null;
};

export type ChangeOperation = "INSERT" | "UPDATE" | "DELETE";

export type ChangeLog = {
  id: string;
  occurredAt: string;
  requestId: string | null;
  actorUserId: string | null;
  dbRole: string | null;
  txId: string | null;
  tableName: string;
  rowId: string | null;
  operation: ChangeOperation;
  changedColumns: string[] | null;
  oldValues: JsonValue | null;
  newValues: JsonValue | null;
};

export type AuthLog = {
  id: string;
  occurredAt: string;
  event: string;
  success: boolean;
  userId: string | null;
  email: string | null;
  ip: string | null;
  userAgent: string | null;
  source: string | null;
  sourceRef: string | null;
  details: JsonValue | null;
};

export type RequestLogDetail = {
  request: RequestLog | null;
  changes: ChangeLog[];
};
