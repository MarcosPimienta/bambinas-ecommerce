import type { Metadata } from "next";
import { Montserrat, Playball } from "next/font/google";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import "./globals.css";

const script = Playball({
  variable: "--font-script",
  weight: "400",
  subsets: ["latin"],
});

const sans = Montserrat({
  variable: "--font-sans",
  weight: ["400", "500", "600"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Bambinas · Panadería y repostería artesanal",
  description:
    "Torticas artesanales en nueve sabores, en cajas de 4, 6 u 8. Arma tu caja en 3D y combina tus sabores favoritos.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${script.variable} ${sans.variable}`}>
      <body>
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
