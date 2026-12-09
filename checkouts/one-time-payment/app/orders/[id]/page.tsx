import { notFound } from "next/navigation";
import { OrderStatus } from "@/components/order-status";
import { orders, syncOrderFromPayment, toPublicOrder } from "@/lib/orders";

/**
 * Where the customer lands after paying, including when Debi sends them back
 * from Mercado Pago or a 3DS challenge. The `payment_id` and `status` Debi adds
 * to the URL are ignored: the order's own payment is re-read from the API.
 */
export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let order = await orders.get(id);
  if (!order) {
    notFound();
  }
  if (order.status === "pending" && order.paymentId) {
    order = (await syncOrderFromPayment(order.paymentId)) ?? order;
  }

  return (
    <>
      <h1>Tu compra</h1>
      <OrderStatus initialOrder={toPublicOrder(order)} />
    </>
  );
}
