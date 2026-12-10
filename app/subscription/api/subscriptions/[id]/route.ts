import { findShopSubscription, publicSubscription } from "@/app/subscription/subscriptions";

/** Polled by the subscription page while the first payment settles. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const shopSubscription = await findShopSubscription(id);
  if (!shopSubscription) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  return Response.json(await publicSubscription(shopSubscription));
}
