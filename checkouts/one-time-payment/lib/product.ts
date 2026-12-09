/**
 * What this landing sells. The server reads the amount from here, never from
 * the browser: a request can't change the price.
 */
export const PRODUCT = {
  id: "curso-online",
  name: "Curso online de finanzas personales",
  description: "Doce clases grabadas, material descargable y acceso de por vida.",
  amount: 25000,
  currency: "ARS",
};

/** Show the Mercado Pago option. Needs a Mercado Pago gateway connected to your Debi account. */
export const MERCADOPAGO_ENABLED = false;

export function formatAmount(amount: number, currency: string = PRODUCT.currency): string {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency }).format(amount);
}
