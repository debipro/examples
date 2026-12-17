import { appUrl } from "@/lib/app-url";
import { cbuOwners, isOwnedBy, NOT_THE_OWNER } from "@/lib/cbu-owners";
import { debi, DebiApiError, type DebiCustomer, type DebiPayment, type DebiPaymentMethod } from "@/lib/debi";
import { orderFromPayment } from "@/app/one-time-payment/orders";
import { PRODUCT } from "@/app/one-time-payment/product";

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
 * Creates the Debi customer and the payment.
 *
 * - Card: charged right away with `binary_mode`, so the answer is approved or
 *   rejected in this same request. A 3DS challenge comes back as a redirect.
 * - CBU: a direct debit. It starts pending and the result arrives by webhook.
 * - Mercado Pago: the payment comes back as `requires_action` with a URL; the
 *   customer pays there and Debi sends them back to /one-time-payment/payment?payment_id=<id>.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as PaymentRequest | null;
  const invalid = validate(body);
  if (invalid || !body) {
    return Response.json({ error: invalid }, { status: 400 });
  }

  try {
    if (body.method === "debi_element" && body.paymentMethodType === "cbu") {
      // Debi identified the account owners when the CBU or alias was tokenized; only the secret key can read them.
      const method = await debi.get<DebiPaymentMethod>(`/payment_methods/${encodeURIComponent(body.paymentMethodId!)}`);
      if (!isOwnedBy(cbuOwners(method), body.identificationNumber)) {
        return Response.json({ error: NOT_THE_OWNER }, { status: 422 });
      }
    }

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
      amount: PRODUCT.amount,
      description: PRODUCT.name,
      // Debi sends the customer here after Mercado Pago or a 3DS challenge, adding
      // `payment_id` and `status`. The page re-reads the payment instead of trusting the status.
      return_url: `${appUrl(request)}/one-time-payment/payment`,
      // Tells the result page and the webhook what was bought. Your app would also store its order id here.
      metadata: { product_id: PRODUCT.id },
    }, body.method === "debi_element" && body.paymentMethodType === "card");

    const order = orderFromPayment(payment);
    return Response.json({
      paymentId: payment.id,
      status: order.status,
      redirectUrl: payment.next_action?.redirect_to_url?.url ?? null,
      message: order.failureMessage,
    });
  } catch (error) {
    console.error(`[payments] could not create the payment: ${error}`);
    const message =
      error instanceof DebiApiError && error.status === 422
        ? error.firstError() ?? "Revisá los datos e intentá de nuevo."
        : "No pudimos procesar el pago. Intentá de nuevo en unos minutos.";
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
