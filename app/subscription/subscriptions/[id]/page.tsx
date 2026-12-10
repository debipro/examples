import { notFound } from "next/navigation";
import { SubscriptionStatus } from "@/app/subscription/subscription-status";
import { findShopSubscription, publicSubscription } from "@/app/subscription/subscriptions";

export default async function SubscriptionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const shopSubscription = await findShopSubscription(id);
  if (!shopSubscription) {
    notFound();
  }

  return (
    <>
      <h1>Tu suscripción</h1>
      <SubscriptionStatus initialSubscription={await publicSubscription(shopSubscription)} />
    </>
  );
}
