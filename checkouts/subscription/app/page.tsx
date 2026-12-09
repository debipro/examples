import Link from "next/link";
import { formatPrice, PLANS } from "@/lib/plans";

export default function Plans() {
  return (
    <>
      <h1>Elegí tu plan</h1>
      {PLANS.map((plan) => (
        <section key={plan.id} className="card">
          <h2>{plan.name}</h2>
          <p className="amount">{formatPrice(plan)}</p>
          <ul className="muted">
            {plan.features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
          <Link href={`/subscribe/${plan.id}`} className="button">Suscribirme</Link>
        </section>
      ))}
    </>
  );
}
