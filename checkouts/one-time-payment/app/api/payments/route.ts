import { randomUUID } from "node:crypto";
import { appUrl } from "@/lib/app-url";
import { debi, DebiApiError, type DebiCustomer, type DebiPayment, type DebiPaymentMethod } from "@/lib/debi";
import { applyPayment, orders } from "@/lib/orders";
import { PRODUCT } from "@/lib/product";

type PaymentRequest = {
  name: string;
  email: string;
  identificationNumber: string;
  method: "debi_element" | "mercadopago";
  /** Token id returned by debi-js. Required when method is "debi_element". */
  paymentMethodId?: string;
  paymentMethodType?: "card" | "cbu";
};

/**
 * Creates the order, the Debi customer and the payment.
 *
 * - Card: charged right away with `binary_mode`, so the answer is approved or
 *   rejected in this same request. A 3DS challenge comes back as a redirect.
 * - CBU: a direct debit. It starts pending and the result arrives by webhook.
 * - Mercado Pago: the payment comes back as `requires_action` with a URL; the
 *   customer pays there and Debi sends them back to /orders/<id>.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as PaymentRequest | null;
  const invalid = validate(body);
  if (invalid || !body) {
    return Response.json({ error: invalid }, { status: 400 });
  }

  const order = await orders.insert({
    id: randomUUID(),
    productId: PRODUCT.id,
    description: PRODUCT.name,
    amount: PRODUCT.amount,
    email: body.email,
    status: "pending",
    paymentId: null,
    paymentStatus: null,
    failureMessage: null,
    createdAt: new Date().toISOString(),
  });

  try {
    const customer = await debi.post<DebiCustomer>("/customers", {
      name: body.name.trim(),
      email: body.email.trim(),
      identification_number: body.identificationNumber.trim(),
    });

    const paymentMethodId =
      body.method === "mercadopago"
        ? (await debi.post<DebiPaymentMethod>("/payment_methods", { type: "mercadopago", customer_id: customer.id })).id
        : body.paymentMethodId!;

    const payment = await createPayment({
      customer_id: customer.id,
      payment_method_id: paymentMethodId,
      amount: order.amount,
      description: order.description,
      // Debi sends the customer here after Mercado Pago or a 3DS challenge, adding
      // `payment_id` and `status`. The page re-reads the payment instead of trusting them.
      return_url: `${appUrl(request)}/orders/${order.id}`,
      metadata: { order_id: order.id },
    }, body.method === "debi_element" && body.paymentMethodType === "card");

    const updated = await applyPayment(order.id, payment);
    return Response.json({
      orderId: order.id,
      status: updated.status,
      redirectUrl: payment.next_action?.redirect_to_url?.url ?? null,
      message: updated.failureMessage,
    });
  } catch (error) {
    console.error("[payments] could not create the payment", { orderId: order.id, error });
    const message =
      error instanceof DebiApiError && error.status === 422
        ? error.firstError() ?? "Revisá los datos e intentá de nuevo."
        : "No pudimos procesar el pago. Intentá de nuevo en unos minutos.";
    await orders.update(order.id, { status: "failed", failureMessage: message });
    return Response.json({ error: message }, { status: error instanceof DebiApiError && error.status === 422 ? 422 : 502 });
  }
}

/**
 * Tries `binary_mode` first for cards. If the account or this card has no
 * gateway that answers instantly, Debi returns 422 without creating a payment,
 * so retrying without it is safe: the card is charged by the regular channel.
 */
async function createPayment(payload: Record<string, unknown>, tryBinaryMode: boolean): Promise<DebiPayment> {
  if (!tryBinaryMode) {
    return debi.post<DebiPayment>("/payments", payload);
  }
  try {
    return await debi.post<DebiPayment>("/payments", { ...payload, binary_mode: true });
  } catch (error) {
    if (cannotUseBinaryMode(error)) {
      return debi.post<DebiPayment>("/payments", payload);
    }
    throw error;
  }
}

function cannotUseBinaryMode(error: unknown): boolean {
  return (
    error instanceof DebiApiError &&
    error.status === 422 &&
    (Boolean(error.errors.binary_mode) ||
      (error.errors.payment_method_id ?? []).some((message) => message.startsWith("Cannot find gateway")))
  );
}

function validate(body: PaymentRequest | null): string | null {
  if (!body?.name?.trim() || !body.email?.trim() || !body.identificationNumber?.trim()) {
    return "Completá nombre, email y DNI.";
  }
  if (!/^\S+@\S+\.\S+$/.test(body.email.trim())) {
    return "El email no es válido.";
  }
  if (!/^\d{7,11}$/.test(body.identificationNumber.trim())) {
    return "El DNI o CUIT tiene que tener entre 7 y 11 números.";
  }
  if (body.method !== "debi_element" && body.method !== "mercadopago") {
    return "Elegí un medio de pago.";
  }
  if (body.method === "debi_element" && !body.paymentMethodId) {
    return "Completá los datos de la tarjeta o el CBU.";
  }
  return null;
}
