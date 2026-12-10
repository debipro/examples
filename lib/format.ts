export const CURRENCY = "ARS";

export function formatAmount(amount: number): string {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency: CURRENCY }).format(amount);
}
