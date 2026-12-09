import type { DebiEvent } from "@/lib/debi";
import { syncFromPayment, syncFromSubscription } from "@/lib/signups";
import { verifyDebiSignature } from "@/lib/webhook-signature";

/**
 * Receives Debi events. Register this URL in Debi (Developers → Webhooks) or,
 * locally, forward events with `debi events tail --forward-to`.
 *
 * - `subscription.*` (created, updated, paused, resumed, cancelled, incomplete…)
 *   refreshes the subscription status.
 * - `payment.*` records each charge of a subscription: the first one, and
 *   every renewal after it.
 *
 * The event is only a notification: the handler re-reads the resource from the
 * API, so a replayed or out-of-order event can't leave a wrong state.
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
  if (event.resource_id && (event.resource === "subscription" || event.resource === "payment")) {
    const signup =
      event.resource === "subscription"
        ? await syncFromSubscription(event.resource_id)
        : await syncFromPayment(event.resource_id);
    console.info("[webhooks]", event.type, event.resource_id, signup ? `signup ${signup.id} → ${signup.status}` : "no matching signup");
  }

  return Response.json({ received: true });
}
