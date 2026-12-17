import { HeroGallery } from "@/components/HeroGallery";
import Image from "next/image";
import { asset } from "@/lib/asset";
import { BoxBuilder } from "@/components/builder/BoxBuilder";

const STEPS = [
  ["Elige la caja", "Hay espacio para 4, 6 u 8 torticas. Elige entre cuatro colores de sticker para cerrar tu caja kraft."],
  ["Combina los sabores", "Repite tus favoritos o elige «Caja surtida» para llenar los espacios libres."],
  ["Elige la entrega", "Agrega la caja al carrito y elige entre recibirla a domicilio o recogerla en tienda."],
];

export default function Home() {
  return (
    <main id="inicio">
      <header className="hero">
        <div className="hero__copy">
          <p className="eyebrow">Torticas artesanales</p>
          <h1>Tradición<br />que<br />amasa.</h1>
          <p className="hero__lead">
            Arma tu cajita Alegría con 4, 6 u 8 torticas. Tenemos nueve sabores para compartir o regalar.
          </p>
          <div className="hero__actions">
            <a className="btn btn--fill" href="#arma">Arma tu caja
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 12h17m-7-7 7 7-7 7" /></svg>
            </a>
            <a className="text-link" href="#como-pedir">Cómo pedir</a>
          </div>
        </div>
        <HeroGallery />
      </header>

      <div className="perks">
        <span>Hecho a mano</span><span>Listo para regalar</span><span>Domicilio o recogida</span>
      </div>

      <section id="arma" className="arma">
        <div className="wrap head">
          <h2>Arma tu caja.</h2>
          <p>Elige el tamaño de tu caja kraft, el color del sticker y tus sabores favoritos.</p>
        </div>
        <BoxBuilder />
      </section>

      <section id="como-pedir" className="block wrap">
        <div className="head"><h2>Cómo pedir.</h2></div>
        <ol className="steps">
          {STEPS.map(([title, text], i) => (
            <li key={title}>
              <b aria-hidden="true">0{i + 1}</b>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
        <p className="demo-note">Tienda en prueba. Los precios están por definir y los pedidos se simulan sin cobro.</p>
      </section>

      <section id="nosotros" className="band">
        <div className="wrap story">
          <div className="labels" aria-hidden="true">
            {["rosa", "miel", "mandarina", "verde"].map((color) => (
              <Image key={color} src={asset(`/img/alegria-${color}.webp`)} width={690} height={228} alt="" />
            ))}
          </div>
          <div>
          <h2 className="script">Dulces momentos,<br />mayor alegría.</h2>
          <p>Bambinas nació en la cocina de casa. Seguimos horneando las torticas a mano. Nos gusta la idea de abrir una caja en la mesa, partir una tortica por la mitad y probar la que eligió alguien más.</p>
          <a className="text-link" href="#arma">Arma tu caja</a>
          </div>
        </div>
      </section>
    </main>
  );
}
