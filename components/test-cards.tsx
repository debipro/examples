"use client";

import { useState } from "react";

/** Numbers Debi's sandbox simulator answers with a fixed result. Any future expiry and any CVC work. */
const TEST_CARDS = [
  { number: "4242 4242 4242 4242", result: "Aprueba el pago" },
  { number: "4000 0000 0000 0002", result: "Rechaza por fondos insuficientes" },
];

/**
 * Sandbox helper for trying the examples. It isn't part of any integration
 * and only shows with a sandbox publishable key (`pk_test_…`).
 */
export function TestCards() {
  const [copied, setCopied] = useState<string | null>(null);
  if (!process.env.NEXT_PUBLIC_DEBI_PUBLIC_KEY?.startsWith("pk_test_")) {
    return null;
  }

  async function copy(number: string) {
    await navigator.clipboard.writeText(number.replaceAll(" ", ""));
    setCopied(number);
  }

  return (
    <aside className="test-cards" aria-label="Tarjetas de prueba">
      <p className="eyebrow">Tarjetas de prueba · sandbox</p>
      {TEST_CARDS.map((card) => (
        <div key={card.number} className="row">
          <div>
            <code>{card.number}</code>
            <p className="muted">{card.result}</p>
          </div>
          <button type="button" className="secondary" onClick={() => copy(card.number)}>
            {copied === card.number ? "Copiada" : "Copiar"}
          </button>
        </div>
      ))}
      <p className="muted">Cualquier vencimiento futuro y cualquier código de seguridad.</p>
    </aside>
  );
}
