import type { Metadata } from "next";
import { CartView } from "@/components/cart/CartView";

export const metadata: Metadata = { title: "Carrito · Bambinas" };

export default function CartPage() {
  return (
    <main className="wrap page">
      <h1 className="script">Tu carrito.</h1>
      <CartView />
    </main>
  );
}
