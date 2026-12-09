/**
 * What this page sells. The server reads amounts from here, never from the
 * browser: a request can't change the price.
 */
export type CatalogItem = {
  id: string;
  title: string;
  description: string;
  amount: number;
  /** `payment` charges once; `subscription` charges every `intervalUnit`. */
  kind: "payment" | "subscription";
  intervalUnit?: "weekly" | "monthly" | "yearly";
  /** Lets the customer change the amount on Debi's checkout. Useful for donations. */
  editableAmount?: boolean;
};

export const CURRENCY = "ARS";

export const CATALOG: CatalogItem[] = [
  {
    id: "entrada-congreso",
    title: "Entrada al congreso",
    description: "Pago único. Acceso a las dos jornadas y al material.",
    amount: 45000,
    kind: "payment",
  },
  {
    id: "membresia-mensual",
    title: "Membresía mensual",
    description: "Se cobra todos los meses hasta que la canceles.",
    amount: 9000,
    kind: "subscription",
    intervalUnit: "monthly",
  },
  {
    id: "donacion-mensual",
    title: "Donación mensual",
    description: "Elegís el monto en el checkout. Se cobra todos los meses.",
    amount: 5000,
    kind: "subscription",
    intervalUnit: "monthly",
    editableAmount: true,
  },
];

export function findItem(id: string): CatalogItem | null {
  return CATALOG.find((item) => item.id === id) ?? null;
}

export function formatAmount(amount: number): string {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency: CURRENCY }).format(amount);
}
