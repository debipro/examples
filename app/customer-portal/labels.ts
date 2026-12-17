/** How payment methods and subscriptions are shown to the customer. Pure, so it's easy to test. */

import { cbuOwners, ownerNames, type IdentifiedCbu } from "../../lib/cbu-owners.ts";

export type PaymentMethodSummary = {
  type: string;
  card?: { name?: string | null; network?: string | null; last_four_digits?: string | null } | null;
  cbu?: ({ bank?: string | null; last_four_digits?: string | null } & IdentifiedCbu["cbu"]) | null;
};

export function paymentMethodLabel(method: PaymentMethodSummary): string {
  if (method.type === "card") {
    const brand = method.card?.name || capitalize(method.card?.network) || "Tarjeta";
    return withLastFour(brand, method.card?.last_four_digits);
  }
  if (method.type === "cbu") {
    const bank = method.cbu?.bank ? `CBU ${method.cbu.bank}` : "CBU";
    const label = withLastFour(bank, method.cbu?.last_four_digits);
    const owners = ownerNames(cbuOwners(method));
    return owners ? `${label} · ${owners}` : label;
  }
  if (method.type === "mercadopago") {
    return "Mercado Pago";
  }
  return method.type.toUpperCase();
}

const INTERVAL_LABEL: Record<string, string> = { weekly: "semana", monthly: "mes", yearly: "año" };

export function intervalLabel(intervalUnit: string): string {
  return INTERVAL_LABEL[intervalUnit] ?? intervalUnit;
}

const SUBSCRIPTION_STATUS_LABEL: Record<string, string> = {
  active: "Activa",
  paused: "Pausada",
  incomplete: "Pago pendiente",
  cancelled: "Cancelada",
  finished: "Finalizada",
  incomplete_expired: "Vencida",
};

export function subscriptionStatusLabel(status: string): string {
  return SUBSCRIPTION_STATUS_LABEL[status] ?? status;
}

function withLastFour(label: string, lastFour: string | null | undefined): string {
  return lastFour ? `${label} •••• ${lastFour}` : label;
}

function capitalize(value: string | null | undefined): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : "";
}
