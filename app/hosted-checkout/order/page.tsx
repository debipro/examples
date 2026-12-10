import { notFound } from "next/navigation";
import { OrderStatus } from "@/app/hosted-checkout/order-status";
import { findShopSession, orderFromSession } from "@/app/hosted-checkout/orders";

/**
 * Debi's `success_url`. Debi appends `?session_id=`; the page re-reads that
 * session from the API instead of trusting the redirect as proof of payment.
 */
export default async function OrderPage({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const { session_id: sessionId } = await searchParams;
  const shopSession = sessionId ? await findShopSession(sessionId) : null;
  if (!shopSession) {
    notFound();
  }

  return (
    <>
      <h1>Tu pedido</h1>
      <OrderStatus initialOrder={orderFromSession(shopSession)} />
    </>
  );
}
