import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Medios de pago · Ejemplo de Debi",
  description: "Autoservicio para que un cliente cambie la tarjeta o el CBU de sus suscripciones de Debi.",
  // Manage links carry a customer token: keep them out of search engines and Referer headers.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-AR">
      <body>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
