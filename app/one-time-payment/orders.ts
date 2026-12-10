import { debi, DebiApiError, type DebiPayment } from "@/lib/debi";
import { PRODUCT } from "./product";
import { orderStatusFromPayment, rejectionMessage, type OrderStatus } from "./status";

/**
 * What the browser may see about a purchase. It's built from the Debi payment
 * on every request: this example keeps no copy. In your app, the order row in
 * your database would store `paymentId`.
 */
export type PublicOrder = {
  paymentId: string;
  description: string;
  amount: number;
  status: OrderStatus;
  paymentStatus: string;
  failureMessage: string | null;
};

export function orderFromPayment(payment: DebiPayment): PublicOrder {
  return {
    paymentId: payment.id,
    description: payment.description ?? PRODUCT.name,
    amount: payment.amount,
    status: orderStatusFromPayment(payment.status),
    paymentStatus: payment.status,
    failureMessage: payment.status === "rejected" ? rejectionMessage(payment.response_message) : null,
  };
}

/**
 * Reads a payment this shop created. Any other payment id returns null, so the
 * result page can't be used to look up the rest of the account's payments.
 */
export async function findShopPayment(paymentId: string): Promise<DebiPayment | null> {
  try {
    const payment = await debi.get<DebiPayment>(`/payments/${encodeURIComponent(paymentId)}`);
    return payment.metadata?.product_id === PRODUCT.id ? payment : null;
  } catch (error) {
    if (error instanceof DebiApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

/**
 * Delivers what was bought: send the course access, mark the order paid in
 * your database. Debi can send the same event more than once, so make this
 * idempotent (for example, skip it if the order is already fulfilled).
 */
export async function fulfillOrder(payment: DebiPayment): Promise<void> {
  console.info(`[fulfil] ${payment.metadata?.product_id} paid with ${payment.id}`);
}
