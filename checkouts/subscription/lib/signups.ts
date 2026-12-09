import { debi, type DebiPayment, type DebiSubscription } from "@/lib/debi";
import { paymentOutcome, signupStatusFromSubscription, type PaymentOutcome, type SignupStatus } from "@/lib/status";
import { jsonStore } from "@/lib/store";

/** This app's record of a subscription. In your app, this belongs on the user or account. */
export type Signup = {
  id: string;
  planId: string;
  planName: string;
  amount: number;
  intervalUnit: "monthly" | "yearly";
  email: string;
  status: SignupStatus;
  customerId: string | null;
  subscriptionId: string | null;
  nextChargeDate: string | null;
  lastPayment: { id: string; amount: number; outcome: PaymentOutcome; message: string | null } | null;
  createdAt: string;
};

/** What the browser may see about a signup. */
export type PublicSignup = Pick<
  Signup,
  "id" | "planId" | "planName" | "amount" | "intervalUnit" | "status" | "nextChargeDate" | "lastPayment"
>;

export const signups = jsonStore<Signup>("signups");

export function toPublicSignup(signup: Signup): PublicSignup {
  const { id, planId, planName, amount, intervalUnit, status, nextChargeDate, lastPayment } = signup;
  return { id, planId, planName, amount, intervalUnit, status, nextChargeDate, lastPayment };
}

export function applySubscription(signupId: string, subscription: DebiSubscription): Promise<Signup> {
  return signups.update(signupId, {
    subscriptionId: subscription.id,
    status: signupStatusFromSubscription(subscription.status),
    nextChargeDate: subscription.upcoming_dates?.[0] ?? null,
  });
}

/** Re-reads the subscription from Debi and updates the signup that owns it. */
export async function syncFromSubscription(subscriptionId: string): Promise<Signup | null> {
  const signup = await signups.find((candidate) => candidate.subscriptionId === subscriptionId);
  if (!signup) {
    return null;
  }
  const subscription = await debi.get<DebiSubscription>(`/subscriptions/${encodeURIComponent(subscriptionId)}`);
  return applySubscription(signup.id, subscription);
}

/**
 * Re-reads a payment and, if it belongs to one of our subscriptions, records
 * it as the last payment and refreshes the subscription status: an approved
 * first payment can turn an incomplete subscription active.
 */
export async function syncFromPayment(paymentId: string): Promise<Signup | null> {
  const payment = await debi.get<DebiPayment>(`/payments/${encodeURIComponent(paymentId)}`);
  if (!payment.subscription) {
    return null;
  }
  const signup = await signups.find((candidate) => candidate.subscriptionId === payment.subscription);
  if (!signup) {
    return null;
  }
  const outcome = paymentOutcome(payment.status);
  await signups.update(signup.id, {
    lastPayment: {
      id: payment.id,
      amount: payment.amount,
      outcome,
      message: outcome === "rejected" ? payment.response_message : null,
    },
  });
  return syncFromSubscription(payment.subscription);
}
