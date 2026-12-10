"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatAmount } from "@/lib/format";
import type { PublicOrder } from "./orders";

const POLL_INTERVAL_MS = 3000;
const POLL_TIMEOUT_MS = 2 * 60 * 1000;

/**
 * Shows the order and, while it's still settling, asks the server for
 * updates. The server re-reads the session from Debi each time.
 */
export function OrderStatus({ initialOrder }: { initialOrder: PublicOrder }) {
  const [order, setOrder] = useState(initialOrder);
  const settling = order.status === "processing" || order.status === "awaiting_checkout";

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
      const response = await fetch(`/hosted-checkout/api/sessions/${encodeURIComponent(order.sessionId)}`, {
        cache: "no-store",
      });
      if (response.ok) {
        setOrder(await response.json());
      }
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [order.sessionId, settling]);

  return (
    <section className="card">
      <p className="muted">{order.description}</p>
      <p className="amount">{formatAmount(order.amount)}</p>
      <StatusMessage order={order} />
    </section>
  );
}

function StatusMessage({ order }: { order: PublicOrder }) {
  switch (order.status) {
    case "paid":
      return <p className="badge success">¡Listo! Recibimos tu pago.</p>;
    case "subscribed":
      return <p className="badge success">¡Listo! Tu suscripción está activa.</p>;
    case "processing":
      return (
        <>
          <p className="badge warning">Estamos procesando tu pago.</p>
          <p className="muted">Los débitos por CBU pueden tardar unos días hábiles en confirmarse.</p>
        </>
      );
    case "awaiting_checkout":
      return (
        <>
          <p className="badge warning">Todavía no completaste el checkout.</p>
          <Link href="/hosted-checkout" className="button secondary">Volver</Link>
        </>
      );
    case "refunded":
      return <p className="badge">Este pago fue devuelto.</p>;
    case "ended":
      return <p className="badge">Esta suscripción ya no está activa.</p>;
    default:
      return (
        <>
          <p className="badge danger">El pago no se pudo completar.</p>
          <Link href="/hosted-checkout" className="button">Volver a intentar</Link>
        </>
      );
  }
}
