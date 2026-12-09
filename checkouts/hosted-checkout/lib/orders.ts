import { debi, type DebiEvent, type DebiPayment, type DebiSession, type DebiSubscription } from "@/lib/debi";
import { orderStatusFromSession, type OrderStatus } from "@/lib/status";
import { jsonStore } from "@/lib/store";

export type Order = {
  id: string;
  itemId: string;
  kind: "payment" | "subscription";
  description: string;
  amount: number;
  status: OrderStatus;
  sessionId: string | null;
  /** The Debi payment or subscription the session created. */
  resourceId: string | null;
  resourceStatus: string | null;
  createdAt: string;
};

/** What the browser may see about an order. */
export type PublicOrder = Pick<Order, "id" | "kind" | "description" | "amount" | "status">;

export const orders = jsonStore<Order>("orders");

export function toPublicOrder(order: Order): PublicOrder {
  const { id, kind, description, amount, status } = order;
  return { id, kind, description, amount, status };
}

/**
 * Reads the session from Debi and updates the order that owns it. Used by the
 * webhook and by the success page; it never trusts anything in the URL.
 */
export async function syncOrderFromSession(sessionId: string): Promise<Order | null> {
  const order = await orders.find((candidate) => candidate.sessionId === sessionId);
  if (!order) {
    return null;
  }
  const session = await debi.get<DebiSession>(`/sessions/${encodeURIComponent(sessionId)}`);
  return orders.update(order.id, {
    status: orderStatusFromSession(session),
    resourceId: session.resource?.id ?? null,
    resourceStatus: session.resource?.status ?? null,
  });
}

/**
 * Finds the checkout session an event belongs to. Session events carry it
 * directly; payment and subscription events point to it through the API.
 */
export async function sessionIdForEvent(event: DebiEvent): Promise<string | null> {
  if (!event.resource_id) {
    return null;
  }
  const id = encodeURIComponent(event.resource_id);

  if (event.resource === "session") {
    return event.resource_id;
  }
  if (event.resource === "subscription") {
    return (await debi.get<DebiSubscription>(`/subscriptions/${id}`)).session_id;
  }
  if (event.resource === "payment") {
    const payment = await debi.get<DebiPayment>(`/payments/${id}`);
    if (payment.session) {
      return payment.session;
    }
    if (payment.subscription) {
      const subscription = await debi.get<DebiSubscription>(`/subscriptions/${encodeURIComponent(payment.subscription)}`);
      return subscription.session_id;
    }
  }
  return null;
}
