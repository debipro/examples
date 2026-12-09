import { debi, type DebiPayment } from "@/lib/debi";
import { orderStatusFromPayment, rejectionMessage, type OrderStatus } from "@/lib/status";
import { jsonStore } from "@/lib/store";

export type Order = {
  id: string;
  productId: string;
  description: string;
  amount: number;
  email: string;
  status: OrderStatus;
  paymentId: string | null;
  paymentStatus: string | null;
  failureMessage: string | null;
  createdAt: string;
};

/** What the browser may see about an order. */
export type PublicOrder = Pick<
  Order,
  "id" | "description" | "amount" | "status" | "paymentStatus" | "failureMessage"
>;

export const orders = jsonStore<Order>("orders");

export function toPublicOrder(order: Order): PublicOrder {
  const { id, description, amount, status, paymentStatus, failureMessage } = order;
  return { id, description, amount, status, paymentStatus, failureMessage };
}

export function applyPayment(orderId: string, payment: DebiPayment): Promise<Order> {
  return orders.update(orderId, {
    paymentId: payment.id,
    paymentStatus: payment.status,
    status: orderStatusFromPayment(payment.status),
    failureMessage: payment.status === "rejected" ? rejectionMessage(payment.response_message) : null,
  });
}

/**
 * Reads the payment from Debi and updates the order that owns it. Used by the
 * webhook and by the return page; it never trusts a status sent by the browser.
 */
export async function syncOrderFromPayment(paymentId: string): Promise<Order | null> {
  const order = await orders.find((candidate) => candidate.paymentId === paymentId);
  if (!order) {
    return null;
  }
  const payment = await debi.get<DebiPayment>(`/payments/${encodeURIComponent(paymentId)}`);
  return applyPayment(order.id, payment);
}
