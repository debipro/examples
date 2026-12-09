import { formatAmount, PRODUCT } from "@/lib/product";
import { CheckoutForm } from "./checkout-form";

export default function Home() {
  return (
    <>
      <header className="card">
        <h1>{PRODUCT.name}</h1>
        <p className="muted">{PRODUCT.description}</p>
        <p className="amount">{formatAmount(PRODUCT.amount)}</p>
      </header>
      <section className="card">
        <h2>Tus datos y el pago</h2>
        <CheckoutForm mercadoPagoEnabled={process.env.NEXT_PUBLIC_MERCADOPAGO_ENABLED === "true"} />
      </section>
    </>
  );
}
