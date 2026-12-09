import { CATALOG, formatAmount } from "@/lib/catalog";

const INTERVAL_LABEL = { weekly: "semana", monthly: "mes", yearly: "año" };

const ERRORS: Record<string, string> = {
  item: "Ese producto no existe.",
  checkout: "No pudimos abrir el checkout. Intentá de nuevo en unos minutos.",
};

export default async function Home({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;

  return (
    <>
      <h1>Elegí qué querés pagar</h1>
      {error && <p className="badge danger">{ERRORS[error] ?? ERRORS.checkout}</p>}
      {CATALOG.map((item) => (
        <section key={item.id} className="card">
          <h2>{item.title}</h2>
          <p className="muted">{item.description}</p>
          <p className="amount">
            {item.editableAmount ? "Desde " : ""}
            {formatAmount(item.amount)}
            {item.intervalUnit ? <span className="muted"> / {INTERVAL_LABEL[item.intervalUnit]}</span> : null}
          </p>
          {/* A plain form POST: no JavaScript needed to reach Debi's checkout. */}
          <form action="/api/checkout" method="post">
            <input type="hidden" name="itemId" value={item.id} />
            <button type="submit">{item.kind === "subscription" ? "Suscribirme" : "Comprar"}</button>
          </form>
        </section>
      ))}
    </>
  );
}
