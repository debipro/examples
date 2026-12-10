import { findShopSession, orderFromSession } from "@/app/hosted-checkout/orders";

/** Polled by the order page while the payment settles. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const shopSession = await findShopSession(id);
  if (!shopSession) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  return Response.json(orderFromSession(shopSession));
}
