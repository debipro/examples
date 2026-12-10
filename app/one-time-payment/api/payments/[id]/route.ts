import { findShopPayment, orderFromPayment } from "@/app/one-time-payment/orders";

/** Polled by the result page while the payment is pending. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const payment = await findShopPayment(id);
  if (!payment) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  return Response.json(orderFromPayment(payment));
}
