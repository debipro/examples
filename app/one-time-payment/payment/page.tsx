import { notFound } from "next/navigation";
import { OrderStatus } from "@/app/one-time-payment/order-status";
import { findShopPayment, orderFromPayment } from "@/app/one-time-payment/orders";

/**
 * Where the customer lands after paying, including when Debi sends them back
 * from Mercado Pago or a 3DS challenge with `?payment_id=…&status=…`. Only the
 * id is used: the payment is re-read from the API instead of trusting `status`.
 */
export default async function PaymentPage({ searchParams }: { searchParams: Promise<{ payment_id?: string }> }) {
  const { payment_id: paymentId } = await searchParams;
  const payment = paymentId ? await findShopPayment(paymentId) : null;
  if (!payment) {
    notFound();
  }

  return (
    <>
      <h1>Tu compra</h1>
      <OrderStatus initialOrder={orderFromPayment(payment)} />
    </>
  );
}
