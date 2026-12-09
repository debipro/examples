import type { DebiEvent } from "@/lib/debi";
import { jsonStore } from "@/lib/store";
import { verifyDebiSignature } from "@/lib/webhook-signature";

/**
 * Events that tell you a customer's payment method changed outside this page:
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

const receivedEvents = jsonStore<{ id: string; type: string; resourceId: string | null; receivedAt: string }>("events");

/**
 * Receives Debi events. Register this URL in Debi (Developers → Webhooks) or,
 * locally, forward events with `debi events tail --forward-to`.
 *
 * This page always reads the payment methods live from Debi, so here the
 * handler only records the events. In your app, this is where you'd refresh
 * your own copy (for example, the "card ending in 4242" you show in settings).
 */
export async function POST(request: Request) {
  const secret = process.env.DEBI_WEBHOOK_SECRET;
  if (!secret) {
    console.error("[webhooks] DEBI_WEBHOOK_SECRET is not set");
    return Response.json({ error: "Webhook secret not configured" }, { status: 500 });
  }

  const rawBody = await request.text();
  if (!verifyDebiSignature(rawBody, request.headers.get("debi-signature"), secret)) {
    return Response.json({ error: "Invalid signature" }, { status: 400 });
  }

  const event = JSON.parse(rawBody) as DebiEvent;
  if (PAYMENT_METHOD_EVENTS.has(event.type) && !(await receivedEvents.get(event.id))) {
    await receivedEvents.insert({
      id: event.id,
      type: event.type,
      resourceId: event.resource_id,
      receivedAt: new Date().toISOString(),
    });
    console.info("[webhooks]", event.type, event.resource_id);
  }

  return Response.json({ received: true });
}
