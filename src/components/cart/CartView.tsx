"use client";

import Link from "next/link";
import { boxLayout, formatPrice } from "@/lib/catalog";
import { cartCount, useCart } from "@/store/cart";
import { useCartHydrated } from "@/store/useCartHydrated";
import { ItemThumb, itemTitle, itemDetail } from "./Item";

export function CartView() {
  const hydrated = useCartHydrated();
  const { items, setQty, remove } = useCart();

  if (!hydrated) return <p className="muted">Cargando tu carrito…</p>;

  if (items.length === 0)
    return (
      <div className="card empty">
        <p className="script" style={{ fontSize: 36 }}>Tu carrito está vacío</p>
        <p className="muted">Elige tus torticas o un pan artesanal.</p>
        <Link className="btn btn--fill" href="/#arma">Arma tu caja</Link> <Link className="btn" href="/#panaderia">Ver panes</Link>
      </div>
    );

  return (
    <div className="cols">
      <div>
        {items.map((it) => (
          <div key={it.id} className="cart-item">
            <ItemThumb item={it} />
            <div className="cart-item__info">
              <h2>{itemTitle(it)}</h2>
              <p>{itemDetail(it)}</p>
              <button className="link-btn" onClick={() => remove(it.id)}>Quitar del carrito</button>
            </div>
            <div className="qty">
              <button className="qb" onClick={() => setQty(it.id, it.qty - 1)} disabled={it.qty <= 1} aria-label="Una unidad menos">−</button>
              <b aria-label={`${it.qty} unidades`}>{it.qty}</b>
              <button className="qb" onClick={() => setQty(it.id, it.qty + 1)} aria-label="Una unidad más">+</button>
            </div>
            <span style={{ minWidth: 110, textAlign: "right" }}>{formatPrice("bread" in it ? null : boxLayout(it.size).price)}</span>
          </div>
        ))}
        <p style={{ marginTop: 18 }}>
          <Link href="/#arma">+ Armar una caja</Link> · <Link href="/#panaderia">+ Agregar pan</Link>
        </p>
      </div>

      <aside className="card summary" aria-label="Resumen">
        <div><span>Unidades</span><span>{cartCount(items)}</span></div>
        <div><span>Subtotal</span><span>Por definir</span></div>
        <div><span>Envío</span><span>Se calcula en el pago</span></div>
        <div className="total"><span>Total</span><span>Por definir</span></div>
        <Link className="btn btn--fill" href="/checkout">Continuar al pago</Link>
      </aside>
    </div>
  );
}
