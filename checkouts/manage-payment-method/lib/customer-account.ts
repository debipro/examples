import { debi, type DebiCustomer, type DebiPaymentMethod, type DebiSubscription } from "@/lib/debi";
import { readManageToken } from "@/lib/manage-link";

/** Subscriptions that still charge, so they should follow the customer's new payment method. */
const CHARGING_STATUSES = new Set(["active", "paused", "incomplete"]);

export type CustomerAccount = {
  customer: DebiCustomer;
  paymentMethods: DebiPaymentMethod[];
  subscriptions: DebiSubscription[];
};

/** Resolves a manage-link token to a Debi customer id, or null when it isn't valid. */
export function customerIdFromToken(token: string): string | null {
  const secret = process.env.MANAGE_LINK_SECRET;
  if (!secret) {
    throw new Error("Missing MANAGE_LINK_SECRET. Copy .env.example to .env.local and fill it in.");
  }
  return readManageToken(token, secret);
}

export async function loadCustomerAccount(customerId: string): Promise<CustomerAccount> {
  const id = encodeURIComponent(customerId);
  const [customer, paymentMethods, subscriptions] = await Promise.all([
    debi.get<DebiCustomer>(`/customers/${id}`),
    debi.get<DebiPaymentMethod[]>(`/customers/${id}/payment_methods`),
    // Without `statuses`, Debi leaves cancelled subscriptions out.
    debi.get<DebiSubscription[]>(`/subscriptions?customer_id=${id}`),
  ]);
  return { customer, paymentMethods, subscriptions };
}

/**
 * Makes a freshly tokenized payment method the customer's default and moves
 * every subscription that still charges onto it. Old methods stay attached:
 * detach them if your business wants only one on file.
 */
export async function replacePaymentMethod(
  customerId: string,
  paymentMethodId: string,
): Promise<{ updatedSubscriptions: number }> {
  await debi.post(`/payment_methods/${encodeURIComponent(paymentMethodId)}/attach`, {
    customer_id: customerId,
    set_default: true,
  });

  const subscriptions = await debi.get<DebiSubscription[]>(`/subscriptions?customer_id=${encodeURIComponent(customerId)}`);
  const charging = subscriptions.filter((subscription) => CHARGING_STATUSES.has(subscription.status));
  for (const subscription of charging) {
    await debi.put(`/subscriptions/${encodeURIComponent(subscription.id)}`, { payment_method_id: paymentMethodId });
  }
  return { updatedSubscriptions: charging.length };
}
