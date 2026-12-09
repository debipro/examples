import { orders, toPublicOrder } from "@/lib/orders";

/** Polled by the order page while the payment is pending. Reads the local copy only. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await orders.get(id);
  if (!order) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  return Response.json(toPublicOrder(order));
}
