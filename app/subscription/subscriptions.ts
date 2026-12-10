import { debi, DebiApiError, type DebiPayment, type DebiSubscription } from "@/lib/debi";
import { findPlan, type Plan } from "./plans";
import { paymentOutcome, signupStatusFromSubscription, type PaymentOutcome, type SignupStatus } from "./status";

/**
 * What the browser may see about a subscription. It's built from Debi on
 * every request: this example keeps no copy. In your app, the user or account
 * row in your database would store `subscriptionId`.
 */
export type PublicSubscription = {
  subscriptionId: string;
  planId: string;
  planName: string;
  amount: number;
  intervalUnit: Plan["intervalUnit"];
  status: SignupStatus;
  nextChargeDate: string | null;
  lastPayment: { id: string; amount: number; outcome: PaymentOutcome; message: string | null } | null;
};

export type ShopSubscription = { subscription: DebiSubscription; plan: Plan };

/**
 * Reads a subscription this shop created, with its plan (`metadata.plan_id`).
 * Any other subscription returns null, so the status page can't be used to
 * look up the rest of the account.
 */
export async function findShopSubscription(subscriptionId: string): Promise<ShopSubscription | null> {
  try {
    const subscription = await debi.get<DebiSubscription>(`/subscriptions/${encodeURIComponent(subscriptionId)}`);
    const plan = subscription.metadata?.plan_id ? findPlan(subscription.metadata.plan_id) : null;
    return plan ? { subscription, plan } : null;
  } catch (error) {
    if (error instanceof DebiApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

/** The subscription plus its latest payment, as the status page shows it. */
export async function publicSubscription({ subscription, plan }: ShopSubscription): Promise<PublicSubscription> {
  const [payment] = await debi.get<DebiPayment[]>(
    `/payments?subscription_id=${encodeURIComponent(subscription.id)}&limit=1`,
  );
  const outcome = payment ? paymentOutcome(payment.status) : null;

  return {
    subscriptionId: subscription.id,
    planId: plan.id,
    planName: plan.name,
    amount: plan.amount,
    intervalUnit: plan.intervalUnit,
    status: signupStatusFromSubscription(subscription.status),
    nextChargeDate: subscription.upcoming_dates?.[0] ?? null,
    lastPayment:
      payment && outcome
        ? {
            id: payment.id,
            amount: payment.amount,
            outcome,
            message: outcome === "rejected" ? payment.response_message : null,
          }
        : null,
  };
}

/**
 * Gives or removes access in your app: an `active` subscription unlocks the
 * plan, anything that ended locks it. Debi can repeat events, so make this
 * idempotent (set the state, don't toggle it).
 */
export async function updateAccess({ subscription, plan }: ShopSubscription): Promise<void> {
  const status = signupStatusFromSubscription(subscription.status);
  console.info(`[access] ${plan.id} for subscription ${subscription.id}: ${status}`);
}
