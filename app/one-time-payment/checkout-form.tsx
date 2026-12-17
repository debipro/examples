"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { PaymentMethodForm, type PaymentMethodFormHandle } from "@/components/payment-method-form";
import { TestCards } from "@/components/test-cards";
import type { DebiPaymentMethodType } from "@/lib/debi-js";

type Method = "debi_element" | "mercadopago";

type PaymentResponse = {
  paymentId: string;
  status: string;
  redirectUrl: string | null;
  message: string | null;
};

export function CheckoutForm({ mercadoPagoEnabled }: { mercadoPagoEnabled: boolean }) {
  const router = useRouter();
  const paymentForm = useRef<PaymentMethodFormHandle>(null);
  const [methodType, setMethodType] = useState<DebiPaymentMethodType>("card");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<Method | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Each pay button submits its own method, so there is no selector to keep in sync.
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const method: Method = submitter?.value === "mercadopago" ? "mercadopago" : "debi_element";
    setError(null);
    setSubmitting(method);
    const form = new FormData(event.currentTarget);

    try {
      // Card and CBU data go straight from the browser to Debi; this app only sees the token id.
      const token = method === "debi_element" ? await paymentForm.current?.tokenize() : null;
      const response = await fetch("/one-time-payment/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          email: form.get("email"),
          identificationNumber: form.get("identificationNumber"),
          method,
          paymentMethodId: token?.id,
          paymentMethodType: token?.type,
        }),
      });
      const result = (await response.json()) as PaymentResponse & { error?: string };
      if (!response.ok) {
        throw new Error(result.error ?? "No pudimos procesar el pago.");
      }
      if (result.redirectUrl) {
        window.location.href = result.redirectUrl;
        return;
      }
      if (result.status === "failed") {
        throw new Error(result.message ?? "El pago fue rechazado.");
      }
      router.push(`/one-time-payment/payment?payment_id=${encodeURIComponent(result.paymentId)}`);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "No pudimos procesar el pago.");
      setSubmitting(null);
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

      {mercadoPagoEnabled && (
        <>
          <button type="submit" value="mercadopago" className="mercadopago" disabled={submitting !== null}>
            {submitting === "mercadopago" ? "Te llevamos a Mercado Pago…" : "Pagar con Mercado Pago"}
          </button>
          <p className="divider">o pagá con tarjeta o CBU</p>
        </>
      )}

      <PaymentMethodForm ref={paymentForm} onTypeChange={setMethodType} />
      <TestCards type={methodType} />

      {error && <p className="error">{error}</p>}
      <button type="submit" value="debi_element" disabled={submitting !== null}>
        {submitting === "debi_element" ? "Procesando…" : "Pagar"}
      </button>
    </form>
  );
}
