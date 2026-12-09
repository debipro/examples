import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pago único · Ejemplo de Debi",
  description: "Landing de pago único con tarjeta, CBU o Mercado Pago, integrada con Debi.",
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
