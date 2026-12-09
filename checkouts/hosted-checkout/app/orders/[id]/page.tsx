import { notFound } from "next/navigation";
import { OrderStatus } from "@/components/order-status";
import { orders, syncOrderFromSession, toPublicOrder } from "@/lib/orders";

/**
 * Debi's `success_url`. Debi appends `?session_id=`, but the page re-reads the
 * order's own session from the API instead of trusting the URL.
 */
export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let order = await orders.get(id);
  if (!order) {
    notFound();
  }
  if (order.sessionId && order.status !== "paid" && order.status !== "subscribed") {
    order = (await syncOrderFromSession(order.sessionId)) ?? order;
  }

  return (
    <>
      <h1>Tu pedido</h1>
      <OrderStatus initialOrder={toPublicOrder(order)} />
    </>
  );
}
