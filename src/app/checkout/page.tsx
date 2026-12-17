import type { Metadata } from "next";
import { CheckoutForm } from "@/components/cart/CheckoutForm";

export const metadata: Metadata = { title: "Pago · Bambinas" };

export default function CheckoutPage() {
  return (
    <main className="wrap page">
      <h1 className="script">Finalizar pedido.</h1>
      <CheckoutForm />
    </main>
  );
}
