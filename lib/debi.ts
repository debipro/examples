/**
 * Minimal server-side client for the Debi API (https://debi.pro/docs/api).
 *
 * It reads DEBI_SECRET_KEY, so import it only from route handlers and server
 * components, never from a "use client" file. The types below cover the
 * fields these examples read; the API returns more.
 */

const LIVE_API_URL = "https://api.debi.pro/v1";
const TEST_API_URL = "https://api.debi-test.pro/v1";

export type DebiCustomer = {
  id: string;
  name: string | null;
  email: string | null;
  default_payment_method_id: string | null;
  /** DNI or CUIT. */
  identification_number?: string | null;
};

export type DebiPaymentMethod = {
  id: string;
  type: string;
  card?: {
    name?: string | null;
    network?: string | null;
    last_four_digits?: string | null;
    expiration_month?: number | null;
    expiration_year?: number | null;
  } | null;
  cbu?: {
    bank?: string | null;
    last_four_digits?: string | null;
    /** Account owners, with CBU identification. Only when read with the secret key. */
    identification?: { owners?: { id?: string | null; display_name?: string | null }[] | null } | null;
  } | null;
};

export type DebiPaymentStatus =
  | "pending_submission"
  | "submitted"
  | "requires_action"
  | "incomplete"
  | "will_retry"
  | "approved"
  | "rejected"
  | "failed"
  | "cancelled"
  | "chargeback"
  | "refunded"
  | "partially_refunded";

export type DebiPayment = {
  id: string;
  status: DebiPaymentStatus;
  amount: number;
  description: string | null;
  /** Why the charge failed, in words the customer can read. */
  response_message: string | null;
  retryable: boolean;
  charge_date: string | null;
  /** Debi's page for this payment: retry, finish or see its state. Always present. */
  hosted_payment_url: string;
  metadata: Record<string, string> | null;
  next_action: {
    type: string;
    redirect_to_url?: { url: string };
  } | null;
  /** Id of the checkout session that created this payment, if any. */
  session: string | null;
  /** Id of the subscription that generated this payment, if any. */
  subscription: string | null;
  customer: DebiCustomer | null;
  payment_method: DebiPaymentMethod | null;
};

export type DebiSubscriptionStatus =
  | "active"
  | "paused"
  | "cancelled"
  | "finished"
  | "incomplete"
  | "incomplete_expired";

export type DebiSubscription = {
  id: string;
  status: DebiSubscriptionStatus;
  amount: number;
  description: string;
  interval_unit: "weekly" | "monthly" | "yearly";
  /** Next charge dates, as YYYY-MM-DD. */
  upcoming_dates: string[];
  payment_method: DebiPaymentMethod | null;
  /** Id of the checkout session that created this subscription, if any. */
  session_id: string | null;
  metadata: Record<string, string> | null;
};

export type DebiSession = {
  id: string;
  kind: "payment" | "subscription" | "mandate";
  description: string;
  /** A decimal string, like "45000.00". */
  amount: string;
  /** Debi's hosted checkout page. Send the customer here. */
  public_uri: string;
  completed_at: string | null;
  /** The payment or subscription the session created, once the customer completes it. */
  resource: { id: string; status: string; metadata?: Record<string, string> | null } | null;
};

export type DebiBillingPortalSession = {
  id: string;
  url: string;
};

export type DebiBillingPortalConfiguration = {
  id: string;
  active: boolean;
  is_default: boolean;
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
    throw new Error("Missing DEBI_SECRET_KEY. Copy .env.example to .env and fill it in.");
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
