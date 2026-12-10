import { findShopSubscription, updateAccess } from "@/app/subscription/subscriptions";
import { debi, type DebiEvent, type DebiPayment } from "@/lib/debi";

/**
 * Called by `/api/webhooks` once the signature is verified. Subscription
 * events and the payments of each renewal both lead to the subscription,
 * which is re-read from the API: an approved first payment can turn an
 * incomplete subscription active, and a rejected renewal can end it.
 */
export async function handleSubscriptionEvent(event: DebiEvent): Promise<void> {
  if (!event.resource_id || (event.resource !== "subscription" && event.resource !== "payment")) {
    return;
  }
  const subscriptionId =
    event.resource === "subscription"
      ? event.resource_id
      : (await debi.get<DebiPayment>(`/payments/${encodeURIComponent(event.resource_id)}`)).subscription;
  const shopSubscription = subscriptionId ? await findShopSubscription(subscriptionId) : null;
  if (!shopSubscription) {
    return;
  }
  console.info("[subscription]", event.type, shopSubscription.subscription.id, `→ ${shopSubscription.subscription.status}`);
  await updateAccess(shopSubscription);
}
