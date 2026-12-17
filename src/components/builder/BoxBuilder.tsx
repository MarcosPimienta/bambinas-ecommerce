"use client";

import dynamic from "next/dynamic";
import { asset } from "@/lib/asset";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { STICKERS, BOX_SIZES, FLAVORS, FLAVOR_BY_ID, stickerColor, boxLayout, formatPrice } from "@/lib/catalog";
import { useBuilder } from "@/store/builder";
import { OvenFire } from "./OvenFire";
import { useCart } from "@/store/cart";

const BoxScene = dynamic(() => import("./BoxScene"), {
  ssr: false,
  loading: () => <div className="stage__msg">Cargando la caja en 3D…</div>,
});

export function BoxBuilder() {
  const { size, color, slots, closed, focused, setSize, setSticker, add, removeOne, fillMixed, clear, setClosed, reset } =
    useBuilder();
  const workshop = useRef<HTMLDivElement>(null);
  const addBox = useCart((s) => s.addBox);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const used = slots.filter(Boolean).length;
  const full = used === size;
  const counts = FLAVORS.map((f) => ({ f, n: slots.filter((s) => s === f.id).length })).filter((x) => x.n > 0);
  const note = focused ? FLAVOR_BY_ID[focused] : null;

  const addToCart = () => {
    addBox({ size, color, flavors: slots.filter((s) => s !== null) });
    reset();
    setToast(`Caja x${size} agregada al carrito.`);
  };

  return (
    <div className="builder">
      <div className="stage" role="group" aria-label={`Vista 3D de tu caja kraft x${size} con sticker ${stickerColor(color).name} con ${used} torticas`}>
        <div ref={workshop} className="stage__workshop" aria-hidden="true"><OvenFire /></div>
        <BoxScene workshop={workshop} />
        <div className="stage__hint">
          Arrastra para girar{used > 0 && !closed && " · Toca una tortica para quitarla"}
        </div>
      </div>

      <aside className="panel">
        <div>
          <h3>Tamaño</h3>
          <div className="row">
            {BOX_SIZES.map((b) => (
              <button key={b.size} className="pill" aria-pressed={size === b.size} onClick={() => setSize(b.size)}>
                Caja x{b.size}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3>Color del sticker</h3>
          <div className="stickers">
            {STICKERS.map((c) => (
              <button key={c.id} className="sticker" aria-pressed={color === c.id} onClick={() => setSticker(c.id)}>
                <Image src={asset(`/img/alegria-${c.id}.webp`)} width={165} height={51} alt="" />
                {c.name}
              </button>
            ))}
          </div>
          <button className="ghost seal-toggle" onClick={() => setClosed(!closed)}>
            {closed ? "Abrir caja" : "Cerrar caja"}
          </button>
        </div>

        <div>
          <div className="flavor-heading">
            <h3>Sabores</h3>
            <button className="ghost" onClick={fillMixed} disabled={full}>Caja surtida</button>
          </div>
          <div className="slots" aria-hidden="true">
            {slots.map((s, i) => (
              <i key={i} style={s ? { background: FLAVOR_BY_ID[s].chip } : undefined} />
            ))}
          </div>
          <p className="count" role="status">
            {full ? `¡Caja completa! ${used} de ${size} torticas` : `${used} de ${size} torticas · faltan ${size - used}`}
          </p>

          <div className="flavors">
            {FLAVORS.map((f) => {
              const n = slots.filter((s) => s === f.id).length;
              return (
                <button key={f.id} className="fl" disabled={full} onClick={() => add(f.id)} data-selected={n > 0} aria-label={`Agregar ${f.name}`} aria-describedby={`info-${f.id}`}>
                  <Image src={f.image} width={64} height={60} alt="" />
                  {f.name}
                  <span hidden id={`info-${f.id}`}>{n} en la caja. {f.description}</span>
                  {n > 0 && <span className="fl__n">{n}</span>}
                </button>
              );
            })}
          </div>
          <div
            key={note?.id ?? "none"}
            className={`fnote${note ? " fnote--pop" : ""}`}
            style={note ? ({ "--c": note.chip } as React.CSSProperties) : undefined}
            aria-live="polite"
          >
            {note ? (
              <>
                <Image src={note.image} alt="" width={84} height={79} />
                <div>
                  <h4>{note.name}</h4>
                  <p>{note.description}</p>
                </div>
              </>
            ) : (
              <p className="note">Toca un sabor para conocerlo y agregarlo a tu caja.</p>
            )}
          </div>
        </div>

        <div className="tools">

          <button className="ghost" disabled={!used} onClick={clear}>Vaciar</button>

        </div>

        <div>
          <h3>Tu caja</h3>
          <ul className="list">
            <li>
              <span>Kraft x{size} · Sticker {stickerColor(color).name}</span>
              <span>{formatPrice(boxLayout(size).price)}</span>
            </li>
            {counts.length === 0 && (
              <li>
                <span className="note">Aún sin sabores</span>
              </li>
            )}
            {counts.map(({ f, n }) => (
              <li key={f.id}>
                <span>
                  <span className="sw" style={{ background: f.chip }} />
                  {f.name}
                </span>
                <span className="qty">
                  <button className="qb" onClick={() => removeOne(f.id)} aria-label={`Quitar una tortica de ${f.name}`}>−</button>
                  <b>{n}</b>
                  <button className="qb" onClick={() => add(f.id)} disabled={full} aria-label={`Agregar una tortica de ${f.name}`}>+</button>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <button className="btn btn--fill" disabled={!full} onClick={addToCart}>
          Agregar al carrito
        </button>
        <p className="note">Tienda en prueba. Los pedidos se simulan sin cobro.</p>
      </aside>

      {toast && (
        <div className="toast" role="status">
          {toast}
          <Link href="/carrito">Ver carrito</Link>
        </div>
      )}
    </div>
  );
}
