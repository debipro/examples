import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createManageToken, manageLinkSecret } from "@/app/customer-portal/manage-link";
import { customerWithSubscription } from "@/app/customer-portal/portal";

/**
 * Demo entry: signs a link for a customer of your account and opens it, so
 * you can try the page without `npm run manage-link`. In production you email the
 * link instead, and this page doesn't exist.
 */
export default async function DemoManageLink() {
  // Reads your account on every request; without this, Next.js renders the page once at build time.
  await connection();
  const customer = await customerWithSubscription();
  if (!customer) {
    return (
      <section className="card">
        <h1>Tu cuenta no tiene clientes</h1>
        <p className="muted">Creá uno con el ejemplo de pago único o de suscripción y volvé a esta página.</p>
      </section>
    );
  }
  redirect(`/customer-portal/manage/${createManageToken(customer.id, manageLinkSecret())}?demo=1`);
}
