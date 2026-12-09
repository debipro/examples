import { randomUUID } from "node:crypto";
import { appUrl } from "@/lib/app-url";
import { findItem } from "@/lib/catalog";
import { debi, type DebiSession } from "@/lib/debi";
import { orders } from "@/lib/orders";

/**
 * Receives the "Comprar" form, creates a Debi checkout session and redirects
 * the customer to it. Debi's checkout collects the customer's data and payment
 * method, shows the result, lets them retry, and finally sends them to
 * `success_url` with `?session_id=` appended.
 */
export async function POST(request: Request) {
  const baseUrl = appUrl(request);
  const form = await request.formData();
  const item = findItem(String(form.get("itemId") ?? ""));
  if (!item) {
    return Response.redirect(`${baseUrl}/?error=item`, 303);
  }

  const order = await orders.insert({
    id: randomUUID(),
    itemId: item.id,
    kind: item.kind,
    description: item.title,
    amount: item.amount,
    status: "awaiting_checkout",
    sessionId: null,
    resourceId: null,
    resourceStatus: null,
    createdAt: new Date().toISOString(),
  });

  try {
    const session = await debi.post<DebiSession>("/sessions", {
      kind: item.kind,
      amount: item.amount,
      description: item.title,
      success_url: `${baseUrl}/orders/${order.id}`,
      metadata: { order_id: order.id },
      ...(item.editableAmount ? { editable_amount: true } : {}),
      ...(item.kind === "subscription" ? { interval_unit: item.intervalUnit, interval: 1 } : {}),
    });
    await orders.update(order.id, { sessionId: session.id });
    return Response.redirect(session.public_uri, 303);
  } catch (error) {
    console.error("[checkout] could not create the session", { orderId: order.id, error });
    await orders.update(order.id, { status: "failed" });
    return Response.redirect(`${baseUrl}/?error=checkout`, 303);
  }
}
