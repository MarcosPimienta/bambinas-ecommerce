import Image from "next/image";
import { asset } from "@/lib/asset";
import { BoxBuilder } from "@/components/builder/BoxBuilder";

const STEPS = [
  ["Elige la caja", "Hay espacio para 4, 6 u 8 torticas. Escoge el empaque kraft o verde oliva."],
  ["Combina los sabores", "Repite tus favoritos o elige «Caja surtida» para llenar los espacios libres."],
  ["Elige la entrega", "Agrega la caja al carrito y elige entre recibirla a domicilio o recogerla en tienda."],
];

export default function Home() {
  return (
    <main id="inicio">
      <header className="hero">
        <div className="hero__copy">
          <p className="eyebrow">
            <Image src={asset("/img/espiga-oscuro.svg")} alt="" width={9} height={34} />
            Repostería artesanal
          </p>
          <h1>Alegría en <span className="script">cada bocado</span></h1>
          <p className="hero__lead">
            Elige entre nueve sabores y arma tu caja de 4, 6 u 8 torticas para compartir o regalar.
          </p>
          <div className="hero__actions">
            <a className="btn btn--fill" href="#arma">Arma tu caja
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 12h17m-7-7 7 7-7 7" /></svg>
            </a>
            <a className="text-link" href="#como-pedir">Cómo pedir</a>
          </div>
          <Image className="branch" src={asset("/img/rama-kraft.svg")} alt="" width={240} height={236} />
        </div>
        <div className="hero__photo">
          <Image src={asset("/img/hero.jpg")} fill priority sizes="(max-width: 760px) 100vw, 53vw"
            alt="Caja verde Bambinas abierta con torticas surtidas y una tarjeta de sabores" />
        </div>
      </header>

      <div className="perks">
        <span>Hecho a mano</span><span>Listo para regalar</span><span>Domicilio o recogida</span>
      </div>

      <section id="arma" className="arma">
        <div className="wrap head">
          <h2>Arma tu caja</h2>
          <p>Elige la caja y toca cada sabor para agregarlo. Puedes repetir tus favoritos.</p>
        </div>
        <BoxBuilder />
      </section>

      <section id="como-pedir" className="block wrap">
        <div className="head"><h2>Cómo pedir</h2></div>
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
        <div className="wrap">
          <h2 className="script">Dulces momentos, mayor alegría</h2>
          <p>En Bambinas horneamos las torticas a mano. Nos gusta la idea de abrir una caja en la mesa, partir una tortica por la mitad y probar la que eligió alguien más.</p>
          <a className="text-link" href="#arma">Arma tu caja</a>
        </div>
      </section>
    </main>
  );
}
