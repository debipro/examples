import { formatAmount } from "@/lib/format";
import { CheckoutForm } from "./checkout-form";
import { MERCADOPAGO_ENABLED, PRODUCT } from "./product";

export default function OneTimePaymentPage() {
  return (
    <>
      <header className="card">
        <h1>{PRODUCT.name}</h1>
        <p className="muted">{PRODUCT.description}</p>
        <p className="amount">{formatAmount(PRODUCT.amount)}</p>
      </header>
      <section className="card">
        <h2>Tus datos y el pago</h2>
        <CheckoutForm mercadoPagoEnabled={MERCADOPAGO_ENABLED} />
      </section>
    </>
  );
}
