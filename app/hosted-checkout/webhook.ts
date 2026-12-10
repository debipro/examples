import { findShopSession, fulfillOrder, orderFromSession, sessionIdForEvent } from "@/app/hosted-checkout/orders";
import type { DebiEvent } from "@/lib/debi";

const HANDLED_RESOURCES = new Set(["session", "payment", "subscription"]);

/**
 * Called by `/api/webhooks` once the signature is verified. The event is only
 * a notification: the session is re-read from the API, so a replayed or
 * out-of-order event can't fulfil an unpaid order.
 */
export async function handleHostedCheckoutEvent(event: DebiEvent): Promise<void> {
  if (!HANDLED_RESOURCES.has(event.resource)) {
    return;
  }
  const sessionId = await sessionIdForEvent(event);
  const shopSession = sessionId ? await findShopSession(sessionId) : null;
  if (!shopSession) {
    return;
  }
  const { status } = orderFromSession(shopSession);
  console.info("[hosted-checkout]", event.type, shopSession.session.id, `→ ${status}`);
  if (status === "paid" || status === "subscribed") {
    await fulfillOrder(shopSession);
  }
}
