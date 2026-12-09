/**
 * How this app reads Debi subscription and payment statuses. Pure functions,
 * so they're easy to test and to adapt to your own account states.
 * https://debi.pro/docs/api#tag/Subscriptions
 */

export type SignupStatus = "active" | "incomplete" | "paused" | "ended";

export function signupStatusFromSubscription(subscriptionStatus: string): SignupStatus {
  switch (subscriptionStatus) {
    case "active":
      return "active";
    case "incomplete":
      // The first payment was rejected, or hasn't been collected yet.
      return "incomplete";
    case "paused":
      return "paused";
    default:
      // cancelled, finished, incomplete_expired
      return "ended";
  }
}

export type PaymentOutcome = "approved" | "rejected" | "pending";

export function paymentOutcome(paymentStatus: string): PaymentOutcome {
  switch (paymentStatus) {
    case "approved":
      return "approved";
    case "rejected":
    case "failed":
    case "cancelled":
    case "chargeback":
      return "rejected";
    default:
      // pending_submission, submitted, will_retry, requires_action, incomplete
      return "pending";
  }
}

/**
 * Day of the month to charge on, in Argentina's time zone: the day the
 * customer signs up. Debi charges on the last day in shorter months.
 */
export function billingDayOfMonth(now: Date = new Date()): number {
  return Number(
    new Intl.DateTimeFormat("en-US", { timeZone: "America/Argentina/Buenos_Aires", day: "numeric" }).format(now),
  );
}
