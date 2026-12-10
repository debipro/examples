"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatAmount } from "@/lib/format";
import { formatPrice } from "./plans";
import type { PublicSubscription } from "./subscriptions";

const POLL_INTERVAL_MS = 3000;
const POLL_TIMEOUT_MS = 2 * 60 * 1000;

/**
 * Shows the subscription and, until its first payment settles, asks the
 * server for updates. The server re-reads the subscription from Debi each time.
 */
export function SubscriptionStatus({ initialSubscription }: { initialSubscription: PublicSubscription }) {
  const [subscription, setSubscription] = useState(initialSubscription);
  const settling =
    (subscription.status === "active" || subscription.status === "incomplete") && subscription.lastPayment?.outcome !== "approved";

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
      const response = await fetch(`/subscription/api/subscriptions/${encodeURIComponent(subscription.subscriptionId)}`, {
        cache: "no-store",
      });
      if (response.ok) {
        setSubscription(await response.json());
      }
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [subscription.subscriptionId, settling]);

  return (
    <section className="card">
      <p className="muted">Plan {subscription.planName}</p>
      <p className="amount">{formatPrice(subscription)}</p>
      <StatusMessage subscription={subscription} />
      {subscription.lastPayment && (
        <p className="muted">
          Último cobro de {formatAmount(subscription.lastPayment.amount)}: {PAYMENT_LABEL[subscription.lastPayment.outcome]}
          {subscription.lastPayment.message ? ` (${subscription.lastPayment.message})` : ""}
        </p>
      )}
    </section>
  );
}

const PAYMENT_LABEL = { approved: "aprobado", rejected: "rechazado", pending: "en proceso" };

function StatusMessage({ subscription }: { subscription: PublicSubscription }) {
  switch (subscription.status) {
    case "active":
      return (
        <>
          <p className="badge success">¡Listo! Tu suscripción está activa.</p>
          {subscription.nextChargeDate && <p className="muted">Próximo cobro: {formatDate(subscription.nextChargeDate)}.</p>}
        </>
      );
    case "incomplete":
      return (
        <>
          <p className="badge danger">No pudimos cobrar el primer pago.</p>
          <Link href={`/subscription/subscribe/${subscription.planId}`} className="button">Probar con otro medio de pago</Link>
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
