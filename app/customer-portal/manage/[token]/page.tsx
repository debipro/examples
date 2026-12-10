import { customerIdFromToken, loadCustomerAccount } from "@/app/customer-portal/customer-account";
import { formatAmount } from "@/lib/format";
import { intervalLabel, paymentMethodLabel, subscriptionStatusLabel } from "@/app/customer-portal/labels";
import { UpdatePaymentMethod } from "./update-payment-method";

const ERRORS: Record<string, string> = {
  portal: "El portal de Debi no está disponible en este momento. Podés actualizar tu medio de pago acá abajo.",
};

export default async function ManagePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string; demo?: string }>;
}) {
  const { token } = await params;
  const { error, demo } = await searchParams;
  const customerId = customerIdFromToken(token);
  if (!customerId) {
    return (
      <section className="card">
        <h1>El link venció</h1>
        <p className="muted">Pedinos uno nuevo para actualizar tu medio de pago.</p>
      </section>
    );
  }

  const { customer, paymentMethods, subscriptions } = await loadCustomerAccount(customerId);

  return (
    <>
      {demo && (
        <p className="badge warning">
          Ejemplo: así ve esta página el cliente que abre el link firmado de tu email. Lo generamos para un cliente
          de tu cuenta con una suscripción activa.
        </p>
      )}
      <h1>Hola{customer.name ? `, ${customer.name}` : ""}</h1>
      {error && <p className="badge warning">{ERRORS[error] ?? ERRORS.portal}</p>}

      <section className="card">
        <h2>Tus suscripciones</h2>
        {subscriptions.length === 0 && <p className="muted">No tenés suscripciones activas.</p>}
        {subscriptions.map((subscription) => (
          <div key={subscription.id} className="row">
            <div>
              <strong>{subscription.description}</strong>
              <p className="muted">
                {formatAmount(subscription.amount)} / {intervalLabel(subscription.interval_unit)} ·{" "}
                {subscription.payment_method ? paymentMethodLabel(subscription.payment_method) : "Sin medio de pago"}
              </p>
            </div>
            <span className="badge">{subscriptionStatusLabel(subscription.status)}</span>
          </div>
        ))}
      </section>

      <section className="card">
        <h2>Tus medios de pago</h2>
        {paymentMethods.length === 0 && <p className="muted">No tenés medios de pago guardados.</p>}
        {paymentMethods.map((method) => (
          <div key={method.id} className="row">
            <span>{paymentMethodLabel(method)}</span>
            {method.id === customer.default_payment_method_id && <span className="badge success">Principal</span>}
          </div>
        ))}
      </section>

      <section className="card">
        <h2>Cambiar medio de pago</h2>
        <p className="muted">El nuevo medio de pago queda como principal y se usa en todas tus suscripciones.</p>
        <UpdatePaymentMethod token={token} />
      </section>

      <section className="card">
        <h2>¿Preferís hacerlo en Debi?</h2>
        <p className="muted">El portal de Debi te deja ver tus pagos y cambiar tus datos.</p>
        <form action="/customer-portal/api/billing-portal" method="post" target="_blank">
          <input type="hidden" name="token" value={token} />
          <button type="submit" className="secondary">Abrir el portal de Debi</button>
        </form>
      </section>
    </>
  );
}
