"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatAmount, formatPrice } from "@/lib/plans";
import type { PublicSignup } from "@/lib/signups";

const POLL_INTERVAL_MS = 3000;
const POLL_TIMEOUT_MS = 2 * 60 * 1000;

/**
 * Shows the subscription and, until its first payment settles, asks the
 * server for updates. The server learns about them from Debi's webhooks.
 */
export function SubscriptionStatus({ initialSignup }: { initialSignup: PublicSignup }) {
  const [signup, setSignup] = useState(initialSignup);
  const settling =
    (signup.status === "active" || signup.status === "incomplete") && signup.lastPayment?.outcome !== "approved";

  useEffect(() => {
    if (!settling) {
      return;
    }
    const startedAt = Date.now();
    const timer = setInterval(async () => {
      if (Date.now() - startedAt > POLL_TIMEOUT_MS) {
        clearInterval(timer);
        return;
      }
      const response = await fetch(`/api/subscriptions/${signup.id}`, { cache: "no-store" });
      if (response.ok) {
        setSignup(await response.json());
      }
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [signup.id, settling]);

  return (
    <section className="card">
      <p className="muted">Plan {signup.planName}</p>
      <p className="amount">{formatPrice(signup)}</p>
      <StatusMessage signup={signup} />
      {signup.lastPayment && (
        <p className="muted">
          Último cobro de {formatAmount(signup.lastPayment.amount)}: {PAYMENT_LABEL[signup.lastPayment.outcome]}
          {signup.lastPayment.message ? ` (${signup.lastPayment.message})` : ""}
        </p>
      )}
    </section>
  );
}

const PAYMENT_LABEL = { approved: "aprobado", rejected: "rechazado", pending: "en proceso" };

function StatusMessage({ signup }: { signup: PublicSignup }) {
  switch (signup.status) {
    case "active":
      return (
        <>
          <p className="badge success">¡Listo! Tu suscripción está activa.</p>
          {signup.nextChargeDate && <p className="muted">Próximo cobro: {formatDate(signup.nextChargeDate)}.</p>}
        </>
      );
    case "incomplete":
      return (
        <>
          <p className="badge danger">No pudimos cobrar el primer pago.</p>
          <Link href={`/subscribe/${signup.planId}`} className="button">Probar con otro medio de pago</Link>
        </>
      );
    case "paused":
      return <p className="badge warning">Tu suscripción está pausada.</p>;
    default:
      return <p className="badge">Esta suscripción ya no está activa.</p>;
  }
}

function formatDate(isoDate: string): string {
  return new Intl.DateTimeFormat("es-AR", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${isoDate}T00:00:00Z`));
}
