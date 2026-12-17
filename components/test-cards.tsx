"use client";

import { useState } from "react";
import type { DebiPaymentMethodType } from "@/lib/debi-js";

type Sample = { value: string; label: string };

/** Numbers Debi's sandbox simulator answers with a fixed result. Any future expiry and any CVC work. */
const TEST_CARDS: Sample[] = [
  { value: "4242424242424242", label: "Aprueba" },
  { value: "4000000000000002", label: "Rechaza" },
];

/**
 * Aliases sandbox identification resolves to fixed owners without calling a
 * bank. Type the owner's DNI or CUIT in the form so the owner check passes.
 */
const TEST_ALIASES: Sample[] = [
  { value: "juan.perez", label: "Juan Pérez · DNI 12345678" },
  { value: "ferreteria.norte", label: "Cuenta conjunta · DNI 12345678" },
  { value: "maria.lopez", label: "Rechaza · DNI 23456789" },
];

/**
 * Sandbox helper for trying the examples. It isn't part of any integration
 * and only shows with a sandbox publishable key (`pk_test_…`). It shows the
 * samples for the payment method selected in the element, or all of them when
 * the customer picks it on Debi's hosted page.
 */
export function TestCards({ type }: { type?: DebiPaymentMethodType }) {
  const [copied, setCopied] = useState<string | null>(null);
  if (!process.env.NEXT_PUBLIC_DEBI_PUBLIC_KEY?.startsWith("pk_test_")) {
    return null;
  }

  async function copy(value: string) {
    await navigator.clipboard.writeText(value);
    setCopied(value);
    setTimeout(() => setCopied((current) => (current === value ? null : current)), 1500);
  }

  function chips(samples: Sample[]) {
    return (
      <div className="test-chips">
        {samples.map((sample) => (
          <button key={sample.value} type="button" className="test-chip" title="Copiar" onClick={() => copy(sample.value)}>
            <code>{sample.value}</code>
            <span>{copied === sample.value ? "Copiado" : sample.label}</span>
          </button>
        ))}
      </div>
    );
  }

  const cards = type !== "cbu";
  const aliases = type !== "card";
  return (
    <aside className="test-cards" aria-label="Datos de prueba">
      <p className="muted">¿No tenés uno a mano? Copiá uno de prueba (sandbox):</p>
      {cards && chips(TEST_CARDS)}
      {aliases && chips(TEST_ALIASES)}
      {cards && <p className="muted">Tarjetas: cualquier vencimiento futuro y cualquier código de seguridad.</p>}
      {aliases && <p className="muted">Alias: usá el DNI o CUIT del titular.</p>}
    </aside>
  );
}
