export default function Home() {
  return (
    <section className="card">
      <h1>Gestión de medios de pago</h1>
      <p className="muted">
        Esta app no tiene login: el cliente entra con un link firmado que le mandás por email, por ejemplo cuando
        se le rechaza un cobro.
      </p>
      <p className="muted">Para generar uno con un cliente de tu cuenta de Debi:</p>
      <pre>npm run link -- CSxxxxxxxx</pre>
    </section>
  );
}
