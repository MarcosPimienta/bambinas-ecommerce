"use client";

import Link from "next/link";
import { Logo } from "./Logo";
import { cartCount, useCart } from "@/store/cart";
import { useCartHydrated } from "@/store/useCartHydrated";

export function SiteHeader() {
  const hydrated = useCartHydrated();
  const count = useCart((s) => cartCount(s.items));

  return (
    <>
      <div className="topbar">Panadería y repostería artesanal · Hecho a mano en cada caja</div>
      <nav className="nav" aria-label="Principal">
        <div className="wrap nav__inner">
          <Link href="/" aria-label="Bambinas, inicio">
            <Logo className="nav__logo" />
          </Link>
          <div className="nav__links">
            <Link href="/#arma">Arma tu caja</Link>
            <Link href="/#como-pedir">Cómo pedir</Link>
            <Link href="/#nosotros">Nosotros</Link>
          </div>
          <Link className="nav__cart" href="/carrito">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z" />
              <path d="M9 8V6a3 3 0 0 1 6 0v2" />
            </svg>
            Carrito ({hydrated ? count : 0})
          </Link>
        </div>
      </nav>
    </>
  );
}
