import { customerIdFromToken, replacePaymentMethod } from "@/app/customer-portal/customer-account";
import { cbuOwners, isOwnedBy, NOT_THE_OWNER } from "@/lib/cbu-owners";
import { debi, DebiApiError, type DebiCustomer, type DebiPaymentMethod } from "@/lib/debi";

type UpdateRequest = {
  /** The manage-link token from the URL. The customer id comes from it, never from the body. */
  token: string;
  /** Token id returned by debi-js. */
  paymentMethodId: string;
};

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as UpdateRequest | null;
  const customerId = body?.token ? customerIdFromToken(body.token) : null;
  if (!customerId) {
    return Response.json({ error: "El link venció. Pedinos uno nuevo." }, { status: 401 });
  }
  if (!body?.paymentMethodId) {
    return Response.json({ error: "Completá los datos de la tarjeta o el CBU." }, { status: 400 });
  }

  try {
    const [customer, method] = await Promise.all([
      debi.get<DebiCustomer>(`/customers/${encodeURIComponent(customerId)}`),
      debi.get<DebiPaymentMethod>(`/payment_methods/${encodeURIComponent(body.paymentMethodId)}`),
    ]);
    // Debi identified the account owners when the CBU or alias was tokenized; only the secret key can read them.
    if (method.type === "cbu" && customer.identification_number && !isOwnedBy(cbuOwners(method), customer.identification_number)) {
      return Response.json({ error: NOT_THE_OWNER }, { status: 422 });
    }
    return Response.json(await replacePaymentMethod(customerId, body.paymentMethodId));
  } catch (error) {
    console.error(`[payment-method] could not replace the payment method for customer ${customerId}: ${error}`);
    const validationError = error instanceof DebiApiError && error.status === 422;
    const message = validationError
      ? (error as DebiApiError).firstError() ?? "Revisá los datos e intentá de nuevo."
      : "No pudimos guardar el medio de pago. Intentá de nuevo en unos minutos.";
    return Response.json({ error: message }, { status: validationError ? 422 : 502 });
  }
}
