import { randomUUID } from "node:crypto";
import { debi, DebiApiError, type DebiCustomer, type DebiSubscription } from "@/lib/debi";
import { findPlan } from "@/lib/plans";
import { applySubscription, signups } from "@/lib/signups";
import { billingDayOfMonth } from "@/lib/status";

type SubscribeRequest = {
  planId: string;
  name: string;
  email: string;
  identificationNumber: string;
  /** Token id returned by debi-js. */
  paymentMethodId: string;
  paymentMethodType: "card" | "cbu";
};

/**
 * Creates the Debi customer, saves the payment method as their default and
 * creates the subscription.
 *
 * With a card, the first payment is charged right away
 * (`first_payment_in_binary_mode`): an approved card leaves the subscription
 * `active`, a rejected one leaves it `incomplete`. With a CBU the first debit
 * takes days; the subscription is created and the result arrives by webhook.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as SubscribeRequest | null;
  const invalid = validate(body);
  const plan = body ? findPlan(body.planId) : null;
  if (invalid || !body || !plan) {
    return Response.json({ error: invalid ?? "Ese plan no existe." }, { status: 400 });
  }

  const signup = await signups.insert({
    id: randomUUID(),
    planId: plan.id,
    planName: plan.name,
    amount: plan.amount,
    intervalUnit: plan.intervalUnit,
    email: body.email.trim(),
    status: "incomplete",
    customerId: null,
    subscriptionId: null,
    nextChargeDate: null,
    lastPayment: null,
    createdAt: new Date().toISOString(),
  });

  try {
    const customer = await debi.post<DebiCustomer>("/customers", {
      name: body.name.trim(),
      email: body.email.trim(),
      identification_number: body.identificationNumber.trim(),
    });
    await signups.update(signup.id, { customerId: customer.id });

    // The customer's default payment method is what Debi charges, and what the
    // billing portal and future payments use.
    await debi.post(`/payment_methods/${encodeURIComponent(body.paymentMethodId)}/attach`, {
      customer_id: customer.id,
      set_default: true,
    });

    const subscription = await createSubscription({
      customer_id: customer.id,
      payment_method_id: body.paymentMethodId,
      amount: plan.amount,
      description: `Plan ${plan.name}`,
      interval_unit: plan.intervalUnit,
      interval: 1,
      ...(plan.intervalUnit === "monthly" ? { day_of_month: billingDayOfMonth() } : {}),
      metadata: { signup_id: signup.id, plan_id: plan.id },
    }, body.paymentMethodType === "card");

    const updated = await applySubscription(signup.id, subscription);
    return Response.json({ signupId: updated.id, status: updated.status });
  } catch (error) {
    console.error("[subscriptions] could not create the subscription", { signupId: signup.id, error });
    const validationError = error instanceof DebiApiError && error.status === 422;
    const message = validationError
      ? (error as DebiApiError).firstError() ?? "Revisá los datos e intentá de nuevo."
      : "No pudimos crear la suscripción. Intentá de nuevo en unos minutos.";
    await signups.update(signup.id, { status: "ended" });
    return Response.json({ error: message }, { status: validationError ? 422 : 502 });
  }
}

/**
 * Tries to charge the first payment of a card subscription instantly. If no
 * gateway on the account can, Debi answers 422 without creating anything, so
 * retrying without the flag is safe: the first payment is charged as usual.
 */
async function createSubscription(payload: Record<string, unknown>, tryBinaryMode: boolean): Promise<DebiSubscription> {
  if (!tryBinaryMode) {
    return debi.post<DebiSubscription>("/subscriptions", payload);
  }
  try {
    return await debi.post<DebiSubscription>("/subscriptions", { ...payload, first_payment_in_binary_mode: true });
  } catch (error) {
    if (error instanceof DebiApiError && error.status === 422 && error.errors.first_payment_in_binary_mode) {
      return debi.post<DebiSubscription>("/subscriptions", payload);
    }
    throw error;
  }
}

function validate(body: SubscribeRequest | null): string | null {
  if (!body?.name?.trim() || !body.email?.trim() || !body.identificationNumber?.trim()) {
    return "Completá nombre, email y DNI.";
  }
  if (!/^\S+@\S+\.\S+$/.test(body.email.trim())) {
    return "El email no es válido.";
  }
  if (!/^\d{7,11}$/.test(body.identificationNumber.trim())) {
    return "El DNI o CUIT tiene que tener entre 7 y 11 números.";
  }
  if (!body.paymentMethodId) {
    return "Completá los datos de la tarjeta o el CBU.";
  }
  return null;
}
