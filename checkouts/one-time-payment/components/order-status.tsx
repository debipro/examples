"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { PublicOrder } from "@/lib/orders";
import { formatAmount } from "@/lib/product";

const POLL_INTERVAL_MS = 3000;
const POLL_TIMEOUT_MS = 2 * 60 * 1000;

/**
 * Shows the order and, while the payment is pending, asks the server for
 * updates. The server learns about them from Debi's webhooks.
 */
export function OrderStatus({ initialOrder }: { initialOrder: PublicOrder }) {
  const [order, setOrder] = useState(initialOrder);

  useEffect(() => {
    if (order.status !== "pending") {
      return;
    }
    const startedAt = Date.now();
    const timer = setInterval(async () => {
      if (Date.now() - startedAt > POLL_TIMEOUT_MS) {
        clearInterval(timer);
        return;
      }
      const response = await fetch(`/api/orders/${order.id}`, { cache: "no-store" });
      if (response.ok) {
        setOrder(await response.json());
      }
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [order.id, order.status]);

  return (
    <section className="card">
      <p className="muted">{order.description}</p>
      <p className="amount">{formatAmount(order.amount)}</p>
      <StatusMessage order={order} />
    </section>
  );
}

function StatusMessage({ order }: { order: PublicOrder }) {
  if (order.status === "paid") {
    return <p className="badge success">¡Listo! Recibimos tu pago.</p>;
  }
  if (order.status === "refunded") {
    return <p className="badge">Este pago fue devuelto.</p>;
  }
  if (order.status === "failed") {
    return (
      <>
        <p className="badge danger">{order.failureMessage ?? "El pago no se pudo completar."}</p>
        <Link href="/" className="button">Volver a intentar</Link>
      </>
    );
  }
  if (order.paymentStatus === "requires_action") {
    return (
      <>
        <p className="badge warning">Todavía no completaste el pago.</p>
        <p className="muted">Si ya pagaste, esperá unos segundos: esta página se actualiza sola.</p>
        <Link href="/" className="button secondary">Volver a intentar</Link>
      </>
    );
  }
  return (
    <>
      <p className="badge warning">Estamos procesando tu pago.</p>
      <p className="muted">
        Los débitos por CBU pueden tardar unos días hábiles en confirmarse.
      </p>
    </>
  );
}
