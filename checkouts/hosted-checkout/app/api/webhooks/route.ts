import type { DebiEvent } from "@/lib/debi";
import { sessionIdForEvent, syncOrderFromSession } from "@/lib/orders";
import { verifyDebiSignature } from "@/lib/webhook-signature";

const HANDLED_RESOURCES = new Set(["session", "payment", "subscription"]);

/**
 * Receives Debi events. Register this URL in Debi (Developers → Webhooks) or,
 * locally, forward events with `debi events tail --forward-to`.
 *
 * The event is only a notification: the handler re-reads the session from the
 * API, so a replayed or out-of-order event can't move an order to a wrong state.
 * Answer 2xx quickly; Debi retries anything else.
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
  if (HANDLED_RESOURCES.has(event.resource)) {
    const sessionId = await sessionIdForEvent(event);
    const order = sessionId ? await syncOrderFromSession(sessionId) : null;
    console.info("[webhooks]", event.type, event.resource_id, order ? `order ${order.id} → ${order.status}` : "no matching order");
  }

  return Response.json({ received: true });
}
