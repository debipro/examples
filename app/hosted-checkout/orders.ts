import { debi, DebiApiError, type DebiEvent, type DebiPayment, type DebiSession, type DebiSubscription } from "@/lib/debi";
import { CATALOG, type CatalogItem } from "./catalog";
import { orderStatusFromSession, type OrderStatus } from "./status";

/**
 * What the browser may see about a purchase. It's built from the Debi session
 * on every request: this example keeps no copy. In your app, the order row in
 * your database would store `sessionId`.
 */
export type PublicOrder = {
  sessionId: string;
  kind: "payment" | "subscription";
  description: string;
  amount: number;
  status: OrderStatus;
};

export type ShopSession = { session: DebiSession; item: CatalogItem };

export function orderFromSession({ session, item }: ShopSession): PublicOrder {
  return {
    sessionId: session.id,
    kind: item.kind,
    description: item.title,
    amount: Number(session.amount),
    status: orderStatusFromSession(session),
  };
}

/**
 * Reads a checkout session this shop created, with the catalog item it sells.
 * Sessions of anything outside the catalog return null, so the order page
 * can't be used to look up the rest of the account.
 */
export async function findShopSession(sessionId: string): Promise<ShopSession | null> {
  try {
    const session = await debi.get<DebiSession>(`/sessions/${encodeURIComponent(sessionId)}`);
    const item = CATALOG.find((candidate) => candidate.title === session.description);
    return item ? { session, item } : null;
  } catch (error) {
    if (error instanceof DebiApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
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

/**
 * Delivers what was bought: send the ticket, start the membership, mark the
 * order paid in your database. Debi can send several events for the same
 * session, so make this idempotent (skip it if the order is already fulfilled).
 */
export async function fulfillOrder({ session, item }: ShopSession): Promise<void> {
  console.info(`[fulfil] ${item.id} from session ${session.id}`);
}
