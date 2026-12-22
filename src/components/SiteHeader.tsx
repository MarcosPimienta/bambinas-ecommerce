"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Logo } from "./Logo";
import { cartCount, useCart } from "@/store/cart";
import { useCartHydrated } from "@/store/useCartHydrated";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const hydrated = useCartHydrated();
  const count = useCart((s) => cartCount(s.items));

  return (
    <nav className="nav" aria-label="Principal"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onClick={(event) => {
        if (event.target instanceof Element && event.target.closest("a")) setOpen(false);
      }}>
        <div className="wrap nav__inner">
          <button type="button" className="nav__toggle" ref={toggle} aria-expanded={open}
            aria-controls="nav-links" aria-label={open ? "Cerrar menú" : "Abrir menú"} onClick={() => setOpen(!open)}>
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
              <path d={open ? "M5 5l14 14M5 19 19 5" : "M2 6h20M2 12h20M2 18h20"} />
            </svg>
          </button>
          <Link href="/" aria-label="Bambinas, inicio">
            <Logo className="nav__logo" />
          </Link>
          <div id="nav-links" className="nav__links" data-open={open}>
            <Link href="/#arma">Arma tu caja</Link>
            <Link href="/#panaderia">Panadería</Link>
            <Link href="/#como-pedir">Cómo pedir</Link>
            <Link href="/#nosotros">Nosotros</Link>
          </div>
          <Link className="nav__cart" aria-label={`Carrito (${hydrated ? count : 0})`} href="/carrito">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z" />
              <path d="M9 8V6a3 3 0 0 1 6 0v2" />
            </svg>
            <span>Carrito</span><b>{hydrated ? count : 0}</b>
          </Link>
        </div>
      </nav>
  );
}
