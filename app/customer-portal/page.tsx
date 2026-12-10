import { createManageToken, manageLinkSecret } from "@/app/customer-portal/manage-link";
import { firstCustomer, loadDefaultConfiguration, portalStep } from "@/app/customer-portal/portal";

const ERRORS: Record<string, string> = {
  portal: "Debi no pudo abrir el portal. Probá de nuevo en un rato.",
  configuration: "Debi no pudo crear el portal. Revisá los logs de la app.",
};

export default async function CustomerPortalPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const [customer, { enabled, configuration }] = await Promise.all([firstCustomer(), loadDefaultConfiguration()]);
  const step = portalStep({ portalEnabled: enabled, customer, configuration });

  return (
    <>
      <header className="stack">
        <h1>Portal de cliente</h1>
        <p className="muted">
          Debi aloja un portal donde tu cliente ve sus pagos, cambia su tarjeta o CBU, actualiza sus datos y cancela
          su suscripción. Vos solo abrís una sesión para ese cliente desde tu backend.
        </p>
      </header>

      {error && <p className="badge danger">{ERRORS[error] ?? ERRORS.portal}</p>}

      {step === "portal_disabled" && (
        <section className="card">
          <h2>El portal no está habilitado</h2>
          <p className="muted">Tu cuenta de Debi todavía no tiene el portal de cliente. Pedile a Debi que lo active.</p>
        </section>
      )}

      {step === "no_customer" && (
        <section className="card">
          <h2>Tu cuenta no tiene clientes</h2>
          <p className="muted">
            Creá uno con el ejemplo de pago único o de suscripción y volvé a esta página.
          </p>
        </section>
      )}

      {customer && step !== "portal_disabled" && (
        <section className="card">
          <p className="eyebrow">Primer cliente de tu cuenta</p>
          <div className="row">
            <div>
              <strong>{customer.name ?? "Sin nombre"}</strong>
              <p className="muted">{customer.email ?? "Sin email"}</p>
            </div>
            <code>{customer.id}</code>
          </div>
          <p className="muted">
            Este ejemplo usa el primer cliente de la lista. En tu app, es el usuario que inició sesión.
          </p>
        </section>
      )}

      {step === "create_portal" && (
        <section className="card">
          <h2>Tu cuenta todavía no tiene portal</h2>
          <p className="muted">
            Lo creamos con todo habilitado: datos del cliente, historial de pagos, cambio de medio de pago y
            cancelación. Después podés ajustarlo.
          </p>
          <form action="/customer-portal/api/billing-portal/configuration" method="post">
            <button type="submit">Crear el portal de cliente</button>
          </form>
        </section>
      )}

      {step === "open_portal" && customer && (
        <section className="card">
          <h2>Abrí el portal</h2>
          <p className="muted">
            Se abre en otra pestaña, como lo vería {customer.name ?? "tu cliente"}. Al salir, Debi lo trae de vuelta
            acá.
          </p>
          <form action="/customer-portal/api/billing-portal" method="post" target="_blank">
            <input type="hidden" name="token" value={createManageToken(customer.id, manageLinkSecret(), 10 * 60)} />
            <input type="hidden" name="from" value="home" />
            <button type="submit">Abrir el portal de cliente</button>
          </form>
        </section>
      )}
    </>
  );
}
