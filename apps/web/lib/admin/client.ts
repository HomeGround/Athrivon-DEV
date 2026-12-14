"use client";

import { API_URL, getAccessToken } from "@/lib/api/client";

/** Sent on every API call from the admin site so the API logs/identifies the client. */
export const ADMIN_CLIENT_HEADER = "admin-web";

/** Error from the admin API (or the network), carrying the HTTP status and the API's error `code`, if any. */
export class AdminApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string
  ) {
    super(message);
    this.name = "AdminApiError";
  }
}

const MFA_ENROLL_CODE = "MFA_ENROLLMENT_REQUIRED";
const MFA_VERIFY_CODE = "MFA_VERIFICATION_REQUIRED";

type RequestOptions = Omit<RequestInit, "body"> & { body?: unknown };

type AdminFetchOptions = RequestOptions & {
  /**
   * Redirect to /login on 401 and to the MFA step on an MFA 403. Pass false
   * for callers (the login form) that handle those responses themselves.
   */
  redirectOnAuthError?: boolean;
};

/** NestJS error bodies are `{ statusCode, message: string | string[], error, code? }`. */
function errorFromBody(status: number, body: unknown): AdminApiError {
  const record = (body && typeof body === "object" ? body : {}) as {
    message?: unknown;
    code?: unknown;
  };
  const message = Array.isArray(record.message)
    ? record.message.join(", ")
    : typeof record.message === "string"
      ? record.message
      : `Request failed (${status})`;

  return new AdminApiError(message, status, typeof record.code === "string" ? record.code : undefined);
}

async function parse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    throw errorFromBody(response.status, await response.json().catch(() => null));
  }
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

function send(path: string, token: string | null, options: RequestOptions): Promise<Response> {
  const { body, headers, ...init } = options;

  return fetch(`${API_URL}${path}`, {
    cache: "no-store",
    ...init,
    headers: {
      ...(body !== undefined && { "Content-Type": "application/json" }),
      "X-Client": ADMIN_CLIENT_HEADER,
      ...(token && { Authorization: `Bearer ${token}` }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

/** Navigates away and never settles, so callers don't flash an error while the page unloads. */
function redirectTo(path: string): Promise<never> {
  window.location.assign(path);
  return new Promise<never>(() => {});
}

/**
 * Authenticated call to the admin API: attaches the Supabase bearer token and
 * `X-Client: admin-web`, and sends the browser to the right place when the API
 * says the session is gone (401 -> /login) or 2FA is missing (403 with code
 * MFA_ENROLLMENT_REQUIRED -> /mfa/enroll, MFA_VERIFICATION_REQUIRED ->
 * /mfa/verify). Other failures throw AdminApiError with the API's message.
 */
export async function adminFetch<T = void>(path: string, options: AdminFetchOptions = {}): Promise<T> {
  const { redirectOnAuthError = true, ...requestOptions } = options;

  let token: string;
  try {
    token = await getAccessToken();
  } catch {
    if (redirectOnAuthError) return redirectTo("/login");
    throw new AdminApiError("Not authenticated", 401);
  }

  const response = await send(path, token, requestOptions);

  if (redirectOnAuthError) {
    if (response.status === 401) return redirectTo("/login");

    if (response.status === 403) {
      const error = errorFromBody(403, await response.clone().json().catch(() => null));
      if (error.code === MFA_ENROLL_CODE) return redirectTo("/mfa/enroll");
      if (error.code === MFA_VERIFY_CODE) return redirectTo("/mfa/verify");
    }
  }

  return parse<T>(response);
}

/** Unauthenticated admin API call (invite preview/accept), still tagged with `X-Client`. */
export async function adminPublicFetch<T = void>(path: string, options: RequestOptions = {}): Promise<T> {
  return parse<T>(await send(path, null, options));
}

/** User-facing message for any thrown value. */
export function errorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  return error instanceof Error && error.message ? error.message : fallback;
}
