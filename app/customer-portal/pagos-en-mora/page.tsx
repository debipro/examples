import { connection } from "next/server";
import { debi, type DebiPayment } from "@/lib/debi";
import { formatAmount } from "@/lib/format";
import { overdueEmail, SENDER_NAME } from "@/app/customer-portal/overdue-email";

/**
 * What to send when Debi rejects a charge. In production you'd react to the
 * `payment.updated` webhook with `status: rejected` and email the customer;
 * here we take the latest rejected payment in your account and show the email.
 */
export default async function OverduePaymentsPage() {
  // Reads your account on every request; without this, Next.js renders the page once at build time.
  await connection();
  const [payment] = await debi.get<DebiPayment[]>("/payments?status=rejected&limit=1");

  return (
    <>
      <header className="stack">
        <h1>Pagos en mora</h1>
        <p className="muted">
          Cuando un cobro se rechaza, mandale al cliente un mail con el <code>hosted_payment_url</code> del pago. Es
          una página de Debi donde lo paga de nuevo, con el mismo medio de pago o con otro. Si el pago es de una
          suscripción, el medio de pago nuevo queda para los próximos cobros.
        </p>
      </header>

      {!payment && (
        <section className="card">
          <h2>Tu cuenta no tiene pagos rechazados</h2>
          <p className="muted">Cuando Debi rechace un cobro, este ejemplo lo va a mostrar acá.</p>
        </section>
      )}

      {payment && <OverdueEmailPreview payment={payment} />}
    </>
  );
}

function OverdueEmailPreview({ payment }: { payment: DebiPayment }) {
  const email = overdueEmail(payment);

  return (
    <>
      <section className="card">
        <p className="eyebrow">Último pago rechazado de tu cuenta</p>
        <div className="row">
          <div>
            <strong>{payment.description ?? "Pago sin descripción"}</strong>
            <p className="muted">
              {formatAmount(payment.amount)} · {payment.customer?.name ?? payment.customer?.email ?? "Sin cliente"}
            </p>
          </div>
          <span className="badge danger">Rechazado</span>
        </div>
        <code>{payment.id}</code>
      </section>

      <article className="email" aria-label="Vista previa del mail">
        <dl className="email-headers">
          <dt>De</dt>
          <dd>{SENDER_NAME}</dd>
          <dt>Para</dt>
          <dd>{payment.customer?.email ?? "tu cliente"}</dd>
          <dt>Asunto</dt>
          <dd>
            <strong>{email.subject}</strong>
          </dd>
        </dl>
        <div className="email-body">
          <p>{email.greeting}</p>
          {email.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          <a className="button" href={payment.hosted_payment_url} target="_blank" rel="noopener noreferrer">
            {email.button}
          </a>
          <p className="muted">Saludos,
            <br />
            {SENDER_NAME}
          </p>
        </div>
      </article>
    </>
  );
}
