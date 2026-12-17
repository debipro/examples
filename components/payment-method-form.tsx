"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import {
  loadDebiSdk,
  type DebiClient,
  type DebiElement,
  type DebiPaymentMethodType,
  type DebiPaymentToken,
} from "@/lib/debi-js";

export type PaymentMethodFormHandle = {
  /** Tokenizes what the customer typed. Throws with a readable message when it's invalid. */
  tokenize: () => Promise<DebiPaymentToken>;
};

/**
 * Mounts Debi's payment-method element (card or CBU). Without `allowedTypes`
 * the SDK shows only the methods enabled on your Debi account.
 */
export function PaymentMethodForm({
  ref,
  onTypeChange,
}: {
  ref: Ref<PaymentMethodFormHandle>;
  /** Called when the customer switches between card and CBU. */
  onTypeChange?: (type: DebiPaymentMethodType) => void;
}) {
  const mountTarget = useRef<HTMLDivElement>(null);
  const client = useRef<DebiClient | null>(null);
  const element = useRef<DebiElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const typeListener = useRef(onTypeChange);
  useEffect(() => {
    typeListener.current = onTypeChange;
  });

  useEffect(() => {
    const publishableKey = process.env.NEXT_PUBLIC_DEBI_PUBLIC_KEY;
    if (!publishableKey) {
      setError("Falta configurar NEXT_PUBLIC_DEBI_PUBLIC_KEY.");
      return;
    }

    let cancelled = false;
    loadDebiSdk()
      .then((Debi) => {
        if (cancelled || !mountTarget.current) {
          return;
        }
        const css = getComputedStyle(mountTarget.current);
        const debi = new Debi(publishableKey);
        const paymentElement = debi
          .elements({
            locale: "es-AR",
            appearance: {
              theme: "debi",
              variables: {
                primary: css.getPropertyValue("--color-primary").trim(),
                primaryForeground: css.getPropertyValue("--color-primary-text").trim(),
                fontFamily: css.fontFamily,
                border: css.getPropertyValue("--gray-30").trim(),
                mutedForeground: css.getPropertyValue("--color-muted").trim(),
                borderRadius: "10px",
                // 16px keeps mobile Safari from zooming into the input on focus.
                fontSize: "16px",
              },
            },
          })
          // With identification the CBU field also takes an alias, and Debi looks up the account
          // owners. The token leaves them out; your server reads them with the secret key.
          // The account needs CBU identification enabled.
          .create("payment-method", { defaultType: "card", strict: true, methods: { cbu: { identification: true } } });
        paymentElement.on("change", (state) => {
          setError(state.error?.message ?? null);
          if (state.type) {
            typeListener.current?.(state.type);
          }
        });
        paymentElement.mount(mountTarget.current);
        client.current = debi;
        element.current = paymentElement;
      })
      .catch((loadError: Error) => {
        if (!cancelled) {
          setError(loadError.message);
        }
      });

    return () => {
      cancelled = true;
      element.current?.unmount();
      element.current = null;
      client.current = null;
    };
  }, []);

  useImperativeHandle(ref, () => ({
    async tokenize() {
      if (!client.current || !element.current) {
        throw new Error("El formulario de pago todavía se está cargando.");
      }
      const result = await client.current.confirmPaymentMethod(element.current);
      if (result.error) {
        setError(result.error.message);
        throw new Error(result.error.message);
      }
      return result.token;
    },
  }), []);

  return (
    <div className="payment-method">
      <div ref={mountTarget} />
      {error && <p className="error">{error}</p>}
    </div>
  );
}
