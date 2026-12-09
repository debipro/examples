/**
 * Minimal server-side client for the Debi API (https://debi.pro/docs/api).
 *
 * It reads DEBI_SECRET_KEY, so import it only from route handlers and server
 * components, never from a "use client" file.
 */

const LIVE_API_URL = "https://api.debi.pro/v1";
const TEST_API_URL = "https://api.debi-test.pro/v1";

export type DebiSession = {
  id: string;
  kind: "payment" | "subscription" | "mandate";
  /** Debi's hosted checkout page. Send the customer here. */
  public_uri: string;
  completed_at: string | null;
  /** The payment or subscription the session created, once the customer completes it. */
  resource: { id: string; status: string } | null;
};

export type DebiPayment = {
  id: string;
  status: string;
  /** Id of the session that created this payment, if any. */
  session: string | null;
  /** Id of the subscription that generated this payment, if any. */
  subscription: string | null;
};

export type DebiSubscription = {
  id: string;
  status: string;
  session_id: string | null;
};

/** Body Debi POSTs to your webhook endpoint (and `debi events tail --forward-to`). */
export type DebiEvent = {
  id: string;
  type: string;
  resource: string;
  resource_id: string | null;
  created_at: string;
  livemode: boolean;
  data: { object: Record<string, unknown> };
};

export class DebiApiError extends Error {
  status: number;
  errors: Record<string, string[]>;

  constructor(message: string, status: number, errors: Record<string, string[]>) {
    super(message);
    this.name = "DebiApiError";
    this.status = status;
    this.errors = errors;
  }

  /** The first validation message Debi returned, if any. */
  firstError(): string | null {
    return Object.values(this.errors)[0]?.[0] ?? null;
  }
}

function secretKey(): string {
  const key = process.env.DEBI_SECRET_KEY;
  if (!key) {
    throw new Error("Missing DEBI_SECRET_KEY. Copy .env.example to .env.local and fill it in.");
  }
  return key;
}

function apiUrl(key: string): string {
  return key.startsWith("sk_live") ? LIVE_API_URL : TEST_API_URL;
}

async function request<T>(method: "GET" | "POST" | "PUT", path: string, body?: object): Promise<T> {
  const key = secretKey();
  const response = await fetch(`${apiUrl(key)}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${key}`,
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const json = (await response.json().catch(() => null)) as {
    data?: T;
    message?: string;
    errors?: Record<string, string[]>;
  } | null;

  if (!response.ok) {
    throw new DebiApiError(
      json?.message ?? `Debi ${method} ${path} failed with HTTP ${response.status}`,
      response.status,
      json?.errors ?? {},
    );
  }
  return json?.data as T;
}

export const debi = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body: object) => request<T>("POST", path, body),
  put: <T>(path: string, body: object) => request<T>("PUT", path, body),
};
