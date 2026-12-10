import { handleCustomerPortalEvent } from "@/app/customer-portal/webhook";
import { handleHostedCheckoutEvent } from "@/app/hosted-checkout/webhook";
import { handleOneTimePaymentEvent } from "@/app/one-time-payment/webhook";
import { handleSubscriptionEvent } from "@/app/subscription/webhook";
import type { DebiEvent } from "@/lib/debi";
import { verifyDebiSignature } from "@/lib/webhook-signature";

/**
 * Receives Debi events for every example. Register this URL in Debi
 * (Developers → Webhooks) or, locally, forward events with
 * `debi events tail --forward-to`.
 *
 * Each example's handler (`app/<example>/webhook.ts`) ignores events that
 * aren't its own. Your app has one of these handlers, not four.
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
  await Promise.all([
    handleHostedCheckoutEvent(event),
    handleOneTimePaymentEvent(event),
    handleSubscriptionEvent(event),
    handleCustomerPortalEvent(event),
  ]);

  return Response.json({ received: true });
}
