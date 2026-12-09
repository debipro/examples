/**
 * How this shop reads Debi payment statuses. Pure functions, so they're easy
 * to test and to adapt to your own order states.
 * https://debi.pro/docs/api#tag/Payments
 */

export type OrderStatus = "pending" | "paid" | "failed" | "refunded";

export function orderStatusFromPayment(paymentStatus: string): OrderStatus {
  switch (paymentStatus) {
    case "approved":
      return "paid";
    case "rejected":
    case "failed":
    case "cancelled":
    case "chargeback":
      return "failed";
    case "refunded":
    case "partially_refunded":
      return "refunded";
    default:
      // pending_submission, submitted, will_retry, requires_action, incomplete:
      // the final status arrives later, by webhook.
      return "pending";
  }
}

export function rejectionMessage(responseMessage: string | null): string {
  return responseMessage
    ? `El pago fue rechazado: ${responseMessage}`
    : "El pago fue rechazado. Probá con otro medio de pago.";
}
