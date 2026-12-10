import { formatAmount } from "../../lib/format.ts";

/** Who the email comes from. Use your business name. */
export const SENDER_NAME = "Tu empresa";

export type OverduePayment = {
  amount: number;
  description: string | null;
  response_message: string | null;
  retryable: boolean;
  charge_date: string | null;
  customer: { name: string | null } | null;
};

export type OverdueEmail = {
  subject: string;
  greeting: string;
  paragraphs: string[];
  button: string;
};

/**
 * The email you send when Debi rejects a charge. Its button points to the
 * payment's `hosted_payment_url`. Pure, so it's easy to test.
 */
export function overdueEmail(payment: OverduePayment): OverdueEmail {
  const amount = formatAmount(payment.amount);
  const what = payment.description ? `${payment.description} (${amount})` : `tu pago de ${amount}`;
  const when = payment.charge_date ? ` del ${formatDate(payment.charge_date)}` : "";
  const firstName = payment.customer?.name?.trim().split(/\s+/)[0];

  return {
    subject: `No pudimos cobrar tu pago de ${amount}`,
    greeting: firstName ? `Hola, ${firstName}:` : "Hola:",
    paragraphs: [
      `No pudimos cobrar ${what}${when}.`,
      ...(payment.response_message ? [`Motivo: ${payment.response_message}.`] : []),
      payment.retryable
        ? "Podés pagarlo ahora con el mismo medio de pago o con otro. Te lleva menos de un minuto."
        : "Entrá para ver el estado del pago.",
    ],
    button: payment.retryable ? "Pagar ahora" : "Ver el pago",
  };
}

/** "2026-06-19" → "19 de junio de 2026", without shifting the day by time zone. */
export function formatDate(isoDate: string): string {
  return new Intl.DateTimeFormat("es-AR", { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(`${isoDate.slice(0, 10)}T00:00:00Z`),
  );
}
