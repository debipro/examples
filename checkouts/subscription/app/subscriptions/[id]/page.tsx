import { notFound } from "next/navigation";
import { SubscriptionStatus } from "@/components/subscription-status";
import { signups, syncFromSubscription, toPublicSignup } from "@/lib/signups";

export default async function SubscriptionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let signup = await signups.get(id);
  if (!signup) {
    notFound();
  }
  if (signup.subscriptionId) {
    signup = (await syncFromSubscription(signup.subscriptionId)) ?? signup;
  }

  return (
    <>
      <h1>Tu suscripción</h1>
      <SubscriptionStatus initialSignup={toPublicSignup(signup)} />
    </>
  );
}
