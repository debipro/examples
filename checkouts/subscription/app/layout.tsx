import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Suscripciones · Ejemplo de Debi",
  description: "Planes con cobro mensual o anual por tarjeta o CBU, integrados con Debi.",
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
