"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { PaymentMethodForm, type PaymentMethodFormHandle } from "@/components/payment-method-form";

type Method = "debi_element" | "mercadopago";

type PaymentResponse = {
  orderId: string;
  status: string;
  redirectUrl: string | null;
  message: string | null;
};

export function CheckoutForm({ mercadoPagoEnabled }: { mercadoPagoEnabled: boolean }) {
  const router = useRouter();
  const paymentForm = useRef<PaymentMethodFormHandle>(null);
  const [method, setMethod] = useState<Method>("debi_element");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    const form = new FormData(event.currentTarget);

    try {
      // Card and CBU data go straight from the browser to Debi; this app only sees the token id.
      const token = method === "debi_element" ? await paymentForm.current?.tokenize() : null;
      const response = await fetch("/api/payments", {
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
        window.location.assign(result.redirectUrl);
        return;
      }
      if (result.status === "failed") {
        throw new Error(result.message ?? "El pago fue rechazado.");
      }
      router.push(`/orders/${result.orderId}`);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "No pudimos procesar el pago.");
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

      {mercadoPagoEnabled && (
        <fieldset>
          <label>
            <input
              type="radio"
              name="method"
              checked={method === "debi_element"}
              onChange={() => setMethod("debi_element")}
            />
            Tarjeta o CBU
          </label>
          <label>
            <input
              type="radio"
              name="method"
              checked={method === "mercadopago"}
              onChange={() => setMethod("mercadopago")}
            />
            Mercado Pago
          </label>
        </fieldset>
      )}

      {method === "debi_element" ? (
        <PaymentMethodForm ref={paymentForm} />
      ) : (
        <p className="muted">Te vamos a llevar a Mercado Pago para que completes el pago.</p>
      )}

      {error && <p className="error">{error}</p>}
      <button type="submit" disabled={submitting}>
        {submitting ? "Procesando…" : "Pagar"}
      </button>
    </form>
  );
}
