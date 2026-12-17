"use client";

import Link from "next/link";
import { stickerColor, boxLayout, formatPrice } from "@/lib/catalog";
import { cartCount, useCart } from "@/store/cart";
import { useCartHydrated } from "@/store/useCartHydrated";
import { BoxThumb, describeFlavors } from "./BoxThumb";

export function CartView() {
  const hydrated = useCartHydrated();
  const { items, setQty, remove } = useCart();

  if (!hydrated) return <p className="muted">Cargando tu carrito…</p>;

  if (items.length === 0)
    return (
      <div className="card empty">
        <p className="script" style={{ fontSize: 36 }}>Tu carrito está vacío</p>
        <p className="muted">Arma una caja con tus sabores favoritos.</p>
        <Link className="btn btn--fill" href="/#arma">Arma tu caja</Link>
      </div>
    );

  return (
    <div className="cols">
      <div>
        {items.map((it) => (
          <div key={it.id} className="cart-item">
            <BoxThumb size={it.size} color={it.color} flavors={it.flavors} />
            <div className="cart-item__info">
              <h2>Caja kraft x{it.size} · Sticker {stickerColor(it.color).name}</h2>
              <p>{describeFlavors(it.flavors)}</p>
              <button className="link-btn" onClick={() => remove(it.id)}>Quitar del carrito</button>
            </div>
            <div className="qty">
              <button className="qb" onClick={() => setQty(it.id, it.qty - 1)} disabled={it.qty <= 1} aria-label="Una caja menos">−</button>
              <b aria-label={`${it.qty} cajas`}>{it.qty}</b>
              <button className="qb" onClick={() => setQty(it.id, it.qty + 1)} aria-label="Una caja más">+</button>
            </div>
            <span style={{ minWidth: 110, textAlign: "right" }}>{formatPrice(boxLayout(it.size).price)}</span>
          </div>
        ))}
        <p style={{ marginTop: 18 }}>
          <Link href="/#arma">+ Armar otra caja</Link>
        </p>
      </div>

      <aside className="card summary" aria-label="Resumen">
        <div><span>Cajas</span><span>{cartCount(items)}</span></div>
        <div><span>Subtotal</span><span>Por definir</span></div>
        <div><span>Envío</span><span>Se calcula en el pago</span></div>
        <div className="total"><span>Total</span><span>Por definir</span></div>
        <Link className="btn btn--fill" href="/checkout">Continuar al pago</Link>
      </aside>
    </div>
  );
}
