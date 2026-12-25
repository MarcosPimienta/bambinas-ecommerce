import { StoreFrame } from "@/components/StoreFrame";
import type { Metadata } from "next";
import { Archivo_Black } from "next/font/google";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import "./globals.css";

const display = Archivo_Black({
  variable: "--font-display",
  weight: "400",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "BAMBINAS. · Tradición que amasa",
  description:
    "Torticas artesanales en nueve sabores, en cajas de 4, 6 u 8. Arma tu caja en 3D y descubre nuestros panes de masa madre, brioche, brioche de chocolate y Keto.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={display.variable}>
      <body>
        <StoreFrame header={<SiteHeader />} footer={<SiteFooter />}>
          {children}
        </StoreFrame>
      </body>
    </html>
  );
}
