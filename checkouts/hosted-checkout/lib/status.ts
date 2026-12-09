/**
 * How this app reads a Debi checkout session. Pure functions, so they're easy
 * to test and to adapt to your own order states.
 * https://debi.pro/docs/api#tag/Sessions
 */

export type OrderStatus =
  | "awaiting_checkout"
  | "processing"
  | "paid"
  | "subscribed"
  | "failed"
  | "refunded"
  | "ended";

export type SessionSnapshot = {
  kind: "payment" | "subscription" | "mandate";
  completed_at: string | null;
  resource: { status: string } | null;
};

export function orderStatusFromSession(session: SessionSnapshot): OrderStatus {
  if (!session.resource) {
    return session.completed_at ? "processing" : "awaiting_checkout";
  }
  return session.kind === "subscription"
    ? statusFromSubscription(session.resource.status)
    : statusFromPayment(session.resource.status);
}

function statusFromPayment(status: string): OrderStatus {
  switch (status) {
    case "approved":
      return "paid";
    case "rejected":
    case "failed":
    case "cancelled":
    case "chargeback":
      return "failed";
    case "refunded":
    case "partially_refunded":
      return "refunded";
    default:
      // pending_submission, submitted, will_retry, requires_action, incomplete
      return "processing";
  }
}

function statusFromSubscription(status: string): OrderStatus {
  switch (status) {
    case "active":
      return "subscribed";
    case "incomplete":
      return "processing";
    default:
      // paused, cancelled, finished, incomplete_expired
      return "ended";
  }
}
