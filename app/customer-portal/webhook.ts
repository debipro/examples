import type { DebiEvent } from "@/lib/debi";

/**
 * Events that tell you a customer's payment method changed outside your app:
 * in Debi's billing portal, by the card network's account updater
 * (`payment_method.automatically_updated`), or through the API.
 */
const PAYMENT_METHOD_EVENTS = new Set([
  "payment_method.attached",
  "payment_method.updated",
  "payment_method.automatically_updated",
  "payment_method.detached",
  "subscription.updated",
]);

/**
 * Called by `/api/webhooks` once the signature is verified. These pages read
 * payment methods live from Debi, so there's nothing to update here. In your
 * app, this is where you'd refresh your own copy (for example, the "card
 * ending in 4242" you show in settings), re-reading it from the API.
 */
export async function handleCustomerPortalEvent(event: DebiEvent): Promise<void> {
  if (PAYMENT_METHOD_EVENTS.has(event.type)) {
    console.info("[customer-portal]", event.type, event.resource_id);
  }
}
