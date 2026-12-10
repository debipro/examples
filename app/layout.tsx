import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ExampleShell, type ExampleEntry } from "@/components/example-shell";
import manifest from "@/examples.json";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ejemplos de Debi",
  description: "Checkouts, suscripciones y portal de cliente integrados con Debi.",
  // Manage links carry a customer token: keep them out of search engines and Referer headers.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  card: "Tarjeta",
  cbu: "CBU",
  mercadopago: "Mercado Pago",
  "account-enabled": "Los de tu cuenta",
};

/** One menu entry per example, or per page when an example lists several. */
const entries: ExampleEntry[] = manifest.examples.flatMap((example) =>
  (example.pages ?? [{ id: example.id, url: example.url, title_es: example.title_es, summary_es: example.summary_es }]).map(
    (page) => ({
      id: page.id,
      url: page.url,
      title: page.title_es,
      summary: page.summary_es,
      meta: [
        example.integration === "hosted" ? "Checkout alojado por Debi" : "Formulario embebido",
        example.payment_methods.map((method) => PAYMENT_METHOD_LABELS[method] ?? method).join(" · "),
      ].join(" · "),
      codeUrl: `${manifest.repository}/tree/main/${example.path}`,
    }),
  ),
);

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-AR">
      <body>
        <ExampleShell entries={entries}>{children}</ExampleShell>
      </body>
    </html>
  );
}
