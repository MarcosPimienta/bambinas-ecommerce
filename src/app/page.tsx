import Image from "next/image";
import { asset } from "@/lib/asset";
import { BoxBuilder } from "@/components/builder/BoxBuilder";

const VALUES = [
  { name: "Artesanalidad", text: "El cuidado de las manos que hornean; lo imperfecto como símbolo de autenticidad." },
  { name: "Calidez", text: "La sensación de hogar, de recuerdos de la infancia y de compartir en la mesa." },
  { name: "Alegría", text: "El pequeño bocado de felicidad que interrumpe la rutina." },
];

const STEPS = [
  { title: "Elige tu caja", text: "Caja de 4, 6 u 8 torticas, en kraft o verde oliva." },
  { title: "Escoge tus sabores", text: "Combina libremente los nueve sabores, o pide la caja surtida." },
  { title: "Recibe o recoge", text: "Domicilio en tu ciudad o recogida en nuestro punto. Pago en línea." },
];

const PERKS = ["Hecho a mano", "Empaque listo para regalar", "Domicilio o recogida"];

export default function Home() {
  return (
    <main>
      <header id="inicio" className="wrap hero">
        <div>
          <h1 className="script">Alegría en cada bocado.</h1>
          <p className="hero__lead">
            Torticas artesanales horneadas a mano en nueve sabores, empacadas en cajas de 4, 6 u 8 para compartir o regalar.
          </p>
          <div className="hero__actions">
            <a className="btn btn--fill" href="#arma">Arma tu caja</a>
            <a className="btn" href="#como-pedir">Cómo pedir</a>
          </div>
          <div className="perks">
            {PERKS.map((p) => (
              <span key={p}>
                <Image src={asset("/img/espiga-oscuro.svg")} alt="" width={6} height={22} />
                {p}
              </span>
            ))}
          </div>
        </div>
        <div>
          <Image
            className="hero__img"
            src={asset("/img/hero.jpg")}
            width={1400}
            height={1278}
            priority
            sizes="(max-width: 900px) 100vw, 600px"
            alt="Caja Bambinas abierta con torticas de varios sabores y la tarjeta Sabores de Alegría"
          />
        </div>
      </header>

      <section id="nosotros" className="values">
        <div className="wrap values__grid">
          {VALUES.map((v) => (
            <article key={v.name}>
              <h2 className="script">{v.name}</h2>
              <p>{v.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="arma" className="arma">
        <div className="wrap head">
          <h2 className="script">Arma tu caja</h2>
          <p>Elige el tamaño, el color y los sabores. Mira cómo cae cada tortica en su lugar y cierra la caja cuando esté lista.</p>
        </div>
        <BoxBuilder />
      </section>

      <section id="como-pedir" className="block wrap">
        <div className="head">
          <h2 className="script">Cómo pedir</h2>
        </div>
        <div className="steps">
          {STEPS.map((s, i) => (
            <div key={s.title}>
              <b>{i + 1}</b>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <p className="script">Dulces momentos, mayor alegría ♡</p>
          <p>
            Bambinas no solo vende repostería; entrega momentos empaquetados. Transformamos lo cotidiano en un instante de disfrute genuino, cálido y hogareño.
          </p>
        </div>
      </section>
    </main>
  );
}
