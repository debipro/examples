"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { PaymentMethodForm, type PaymentMethodFormHandle } from "@/components/payment-method-form";
import { TestCards } from "@/components/test-cards";
import type { DebiPaymentMethodType } from "@/lib/debi-js";

export function SubscribeForm({ planId }: { planId: string }) {
  const router = useRouter();
  const paymentForm = useRef<PaymentMethodFormHandle>(null);
  const [methodType, setMethodType] = useState<DebiPaymentMethodType>("card");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    const form = new FormData(event.currentTarget);

    try {
      // Card and CBU data go straight from the browser to Debi; this app only sees the token id.
      const token = await paymentForm.current?.tokenize();
      const response = await fetch("/subscription/api/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId,
          name: form.get("name"),
          email: form.get("email"),
          identificationNumber: form.get("identificationNumber"),
          paymentMethodId: token?.id,
          paymentMethodType: token?.type,
        }),
      });
      const result = (await response.json()) as { subscriptionId?: string; error?: string };
      if (!response.ok || !result.subscriptionId) {
        throw new Error(result.error ?? "No pudimos crear la suscripción.");
      }
      router.push(`/subscription/subscriptions/${encodeURIComponent(result.subscriptionId)}`);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "No pudimos crear la suscripción.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Nombre y apellido
        <input type="text" name="name" autoComplete="name" required />
      </label>
      <label>
        Email
        <input type="email" name="email" autoComplete="email" required />
      </label>
      <label>
        DNI o CUIT
        <input type="text" name="identificationNumber" inputMode="numeric" pattern="[0-9]{7,11}" required />
      </label>
      <PaymentMethodForm ref={paymentForm} onTypeChange={setMethodType} />
      <TestCards type={methodType} />
      {error && <p className="error">{error}</p>}
      <button type="submit" disabled={submitting}>
        {submitting ? "Procesando…" : "Confirmar suscripción"}
      </button>
    </form>
  );
}
