import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Checkout de Debi · Ejemplo",
  description: "Pagos únicos, suscripciones y donaciones con el checkout alojado de Debi.",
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
