import Link from "next/link";
import { notFound } from "next/navigation";
import { findPlan, formatPrice } from "@/app/subscription/plans";
import { SubscribeForm } from "./subscribe-form";

export default async function SubscribePage({ params }: { params: Promise<{ planId: string }> }) {
  const { planId } = await params;
  const plan = findPlan(planId);
  if (!plan) {
    notFound();
  }

  return (
    <>
      <Link href="/subscription" className="muted">← Cambiar de plan</Link>
      <header className="card">
        <h1>Plan {plan.name}</h1>
        <p className="amount">{formatPrice(plan)}</p>
        <p className="muted">Podés cancelar cuando quieras.</p>
      </header>
      <section className="card">
        <h2>Tus datos y el medio de pago</h2>
        <SubscribeForm planId={plan.id} />
      </section>
    </>
  );
}
