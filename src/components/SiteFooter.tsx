import Link from "next/link";
import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer__cols">
          <div className="footer__col">
            <Logo inverse className="footer__logo" />
            <span>Panadería y repostería artesanal</span>
          </div>
          <div className="footer__col">
            <h2>Tienda</h2>
            <Link href="/#arma">Arma tu caja</Link>
            <Link href="/#panaderia">Panadería</Link>
            <Link href="/#como-pedir">Cómo pedir</Link>
            <Link href="/carrito">Carrito</Link>
          </div>
          <div className="footer__col">
            <h2>Bambinas</h2>
            <Link href="/#nosotros">Nosotros</Link>
            <Link href="/">Inicio</Link>
          </div>
        </div>
        <small>© 2026 Bambinas · Tradición que amasa</small>
      </div>
    </footer>
  );
}
