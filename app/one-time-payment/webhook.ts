import { findShopPayment, fulfillOrder } from "@/app/one-time-payment/orders";
import { orderStatusFromPayment } from "@/app/one-time-payment/status";
import type { DebiEvent } from "@/lib/debi";

/**
 * Called by `/api/webhooks` once the signature is verified. The event is only
 * a notification: the payment is re-read from the API, so a replayed or
 * out-of-order event can't fulfil an unpaid order.
 */
export async function handleOneTimePaymentEvent(event: DebiEvent): Promise<void> {
  if (event.resource !== "payment" || !event.resource_id) {
    return;
  }
  const payment = await findShopPayment(event.resource_id);
  if (!payment) {
    return;
  }
  const status = orderStatusFromPayment(payment.status);
  console.info("[one-time-payment]", event.type, payment.id, `→ ${status}`);
  if (status === "paid") {
    await fulfillOrder(payment);
  }
}
