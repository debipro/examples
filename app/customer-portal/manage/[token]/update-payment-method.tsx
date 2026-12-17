"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { PaymentMethodForm, type PaymentMethodFormHandle } from "@/components/payment-method-form";
import { TestCards } from "@/components/test-cards";
import type { DebiPaymentMethodType } from "@/lib/debi-js";

export function UpdatePaymentMethod({ token }: { token: string }) {
  const router = useRouter();
  const paymentForm = useRef<PaymentMethodFormHandle>(null);
  const [methodType, setMethodType] = useState<DebiPaymentMethodType>("card");
  const [message, setMessage] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    setMessage(null);
    setSaving(true);
    try {
      // Card and CBU data go straight from the browser to Debi; this app only sees the token id.
      const paymentToken = await paymentForm.current?.tokenize();
      const response = await fetch("/customer-portal/api/payment-method", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, paymentMethodId: paymentToken?.id }),
      });
      const result = (await response.json()) as { updatedSubscriptions?: number; error?: string };
      if (!response.ok) {
        throw new Error(result.error ?? "No pudimos guardar el medio de pago.");
      }
      setMessage({ kind: "success", text: "¡Listo! Guardamos tu nuevo medio de pago." });
      router.refresh();
    } catch (saveError) {
      setMessage({
        kind: "error",
        text: saveError instanceof Error ? saveError.message : "No pudimos guardar el medio de pago.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="stack">
      <PaymentMethodForm ref={paymentForm} onTypeChange={setMethodType} />
      <TestCards type={methodType} />
      {message && <p className={message.kind === "success" ? "badge success" : "error"}>{message.text}</p>}
      <button type="button" onClick={save} disabled={saving}>
        {saving ? "Guardando…" : "Guardar medio de pago"}
      </button>
    </div>
  );
}
