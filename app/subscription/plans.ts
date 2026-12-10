import { formatAmount } from "@/lib/format";

/**
 * The plans this page offers. The server reads amounts and intervals from
 * here, never from the browser: a request can't change the price.
 */
export type Plan = {
  id: string;
  name: string;
  amount: number;
  intervalUnit: "monthly" | "yearly";
  features: string[];
};

export const PLANS: Plan[] = [
  {
    id: "basico",
    name: "Básico",
    amount: 6000,
    intervalUnit: "monthly",
    features: ["1 usuario", "Soporte por email"],
  },
  {
    id: "profesional",
    name: "Profesional",
    amount: 15000,
    intervalUnit: "monthly",
    features: ["5 usuarios", "Soporte prioritario", "Reportes"],
  },
  {
    id: "profesional-anual",
    name: "Profesional anual",
    amount: 150000,
    intervalUnit: "yearly",
    features: ["5 usuarios", "Soporte prioritario", "Reportes", "Dos meses bonificados"],
  },
];

const INTERVAL_LABEL = { monthly: "mes", yearly: "año" };

export function findPlan(id: string): Plan | null {
  return PLANS.find((plan) => plan.id === id) ?? null;
}

export function formatPrice(plan: Pick<Plan, "amount" | "intervalUnit">): string {
  return `${formatAmount(plan.amount)} / ${INTERVAL_LABEL[plan.intervalUnit]}`;
}
