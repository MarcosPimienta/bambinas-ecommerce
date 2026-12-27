"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BOX_SIZES, FLAVORS, FLAVOR_BY_ID, boxLayout, formatPrice } from "@/lib/catalog";
import { useBuilder } from "@/store/builder";
import { OvenFire } from "./OvenFire";
import { breadAsset, breadIds, breadLineId, breads, type BreadId } from "@/lib/breads";
import { useCartHydrated } from "@/store/useCartHydrated";
import { type CartItem, cartCount, useCart } from "@/store/cart";

const BoxScene = dynamic(() => import("./BoxScene"), {
  ssr: false,
  loading: () => <div className="stage__msg">Cargando la caja en 3D…</div>,
});

export function BoxBuilder() {
  const { size, slots, closed, focused, setSize, add, removeOne, fillMixed, clear, setClosed, reset } =
    useBuilder();
  const workshop = useRef<HTMLDivElement>(null);
  const hydrated = useCartHydrated();
  const { addBox, addBread, items, setQty, remove } = useCart();
  const count = hydrated ? cartCount(items) : 0;
  type Mode = "box" | "bread";
  // Inspecting a cart item changes the panel without replacing the draft on the table.
  const [draftMode, setDraftMode] = useState<Mode>("box");
  const [editing, setEditing] = useState(true);
  const preview = editing || !count || (draftMode === "box" && slots.some(Boolean)) ? draftMode : null;
  const [draftSliced, setDraftSliced] = useState(false);
  const [draftBread, setDraftBread] = useState<BreadId>("brioche");
  const [focus, setFocus] = useState<string | null>("preview");
  const [inspected, setInspected] = useState<CartItem | null>(null);
  const product = inspected ?? (!preview && count === 1 ? items[0] : null);
  const mode = product ? ("bread" in product ? "bread" : "box") : draftMode;
  const sliced = product && "bread" in product ? !!product.sliced : draftSliced;
  const bread = product && "bread" in product ? product.bread : draftBread;

  function focusProduct(key: string | null, item: CartItem | null) {
    setFocus(key);
    setInspected(item);
  }

  const edit = useCallback((next: Mode) => {
    setDraftMode(next);
    setEditing(true);
    setFocus("preview");
    setInspected(null);
  }, []);

  const [wrapping, setWrapping] = useState<string | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [toast, setToast] = useState<string | null>(null);
  const select = useCallback((next: Mode) => {
    edit(next);
    setWrapping(null);
    setToast(null);
    requestAnimationFrame(() => {
      const builder = stage.current?.parentElement;
      if (builder && builder.getBoundingClientRect().top < 60) {
        builder.scrollIntoView({ block: "start", behavior: "instant" });
      }
    });
  }, [edit]);
  useEffect(() => {
    function navigate(hash: string) {
      if (hash === "#panaderia") select("bread");
      if (hash === "#arma") select("box");
    }
    function click(e: MouseEvent) {
      const link = e.target instanceof Element && e.target.closest("a");
      if (link && link.pathname === location.pathname && !e.ctrlKey && !e.metaKey) navigate(link.hash);
    }
    const sync = () => navigate(location.hash);
    const initial = requestAnimationFrame(sync);
    window.addEventListener("hashchange", sync);
    document.addEventListener("click", click);
    return () => {
      cancelAnimationFrame(initial);
      window.removeEventListener("hashchange", sync);
      document.removeEventListener("click", click);
    };
  }, [select]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const used = slots.filter(Boolean).length;
  const full = used === size;
  const counts = FLAVORS.map((f) => ({ f, n: slots.filter((s) => s === f.id).length })).filter((x) => x.n > 0);
  const note = focused ? FLAVOR_BY_ID[focused] : null;

  function showTable() {
    focusProduct(null, null);
    setDraftMode(mode);
    setEditing(false);
    if (["#panaderia", "#arma"].includes(location.hash)) {
      window.history.replaceState(null, "", "#pedido");
    }
    requestAnimationFrame(() => {
      stage.current?.parentElement?.scrollIntoView({ block: "start", behavior: "instant" });
    });
  }

  const addToCart = () => {
    addBox({ size, color: "verde", flavors: slots.filter((s) => s !== null) });
    reset();
    showTable();
    setToast(`Caja x${size} agregada al carrito.`);
  };

  const loaves = items.filter(item => "bread" in item);

  function removeLoaf(line: (typeof loaves)[number]) {
    setWrapping(null);
    if (line.qty > 1) {
      setQty(line.id, line.qty - 1);
      if (inspected?.id === line.id) {
        focusProduct(line.id + "-0", line);
      }
    } else {
      remove(line.id);
      if (inspected?.id === line.id) focusProduct(preview ? "preview" : null, null);
      if (count === 1 && !preview) {
        setDraftBread(line.bread);
        setDraftSliced(!!line.sliced);
        edit("bread");
      }
    }
    setToast(breads[line.bread].name + " retirado del carrito.");
  }

  function pack(id: BreadId) {
    const key = breadLineId(id, sliced);
    const line = items.find(item => item.id === key);
    showTable();
    setWrapping(key + "-" + (line?.qty ?? 0));
    setDraftBread(id);
    setDraftSliced(sliced);
    addBread(id, sliced);
    setToast(breads[id].name + " agregado al carrito.");
  }

  return (
    <div className="builder" id="pedido">
      <div ref={stage} className="stage" role="group" aria-label={`Mesa 3D · ${count} en el carrito · ${product ? ("bread" in product ? breads[product.bread].name : "Caja x" + product.size) : preview === "box" ? "Caja x" + size : preview === "bread" ? breads[draftBread].name : "Carrito"}`}>
        <div ref={workshop} className="stage__workshop" aria-hidden="true"><OvenFire /></div>
        <BoxScene workshop={workshop} preview={preview} bread={draftBread} sliced={draftSliced} wrapping={wrapping}
          focus={focus} onFocus={focusProduct}
          canRemove={preview === "box" && used > 0 && !closed} />
      </div>

      <aside className="panel">
        <div className="order-tabs" role="group" aria-label="En la mesa">
          <button aria-pressed={mode==="box"} onClick={() => select("box")}>Torticas</button>
          <button aria-pressed={mode==="bread"} onClick={() => select("bread")}>Panadería</button>
        </div>
        {mode === "bread" ? <>
          <div>
            <h3>Elige tu pan</h3>
            <div className="loaves">
              {breadIds.map(id =>
                <button key={id} aria-pressed={bread===id} onClick={() => { setDraftBread(id); select("bread"); }}>
                  <Image src={breadAsset(id,"webp")} width={160} height={125} alt="" />
                  {breads[id].name}
                </button>)}
            </div>
          </div>
          <div>
            <h3>{breads[bread].name}</h3>
            <p>{breads[bread].description}</p>
          </div>
          <div>
            <h3>¿Cómo lo prefieres?</h3>
            <div className="row" role="group" aria-label="Presentación del pan">
              {[false, true].map(cut => (
                <button key={String(cut)} type="button" className="pill" aria-pressed={sliced === cut}
                  onClick={() => { setDraftBread(bread); setDraftSliced(cut); select("bread"); }}>
                  {cut ? "Rebanado" : "Entero"}
                </button>
              ))}
            </div>
          </div>
          {hydrated && loaves.length > 0 && (
            <div>
              <h3>Panes en tu carrito</h3>
              <ul className="list">
                {loaves.map(line => (
                  <li key={line.id}>
                    <span>{breads[line.bread].name} · {line.sliced ? "Rebanado" : "Entero"} × {line.qty}</span>
                    <button type="button" className="link-btn" onClick={() => removeLoaf(line)}
                      aria-label={`Quitar un pan de ${breads[line.bread].name} ${line.sliced ? "rebanado" : "entero"} del carrito`}>
                      Quitar uno
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {sliced && bread !== "masa-madre" && (
            <p className="note">12 rebanadas en total, incluidas las dos tapas.</p>
          )}
          <p className="note">Lo empacamos en una bolsa transparente con un nudo dorado.</p>
          <div className="order-total">Precio por definir</div>
          <button className="btn btn--fill" disabled={!hydrated} onClick={() => pack(bread)}>Agregar al carrito</button>
        </> : <>
        <div>
          <h3>Tamaño</h3>
          <div className="row">
            {BOX_SIZES.map((b) => (
              <button key={b.size} className="pill" aria-pressed={size === b.size} onClick={() => { edit("box"); setSize(b.size); }}>
                Caja x{b.size}
              </button>
            ))}
          </div>
        </div>

        <div>
          <button className="ghost seal-toggle" onClick={() => { edit("box"); setClosed(!closed); }}>
            {closed ? "Abrir caja" : "Cerrar caja"}
          </button>
        </div>

        <div>
          <div className="flavor-heading">
            <h3>Sabores</h3>
            <button className="ghost" onClick={() => { edit("box"); fillMixed(); }} disabled={full}>Caja surtida</button>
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
                <button key={f.id} className="fl" disabled={full} onClick={() => { edit("box"); add(f.id); }} data-selected={n > 0} aria-label={`Agregar ${f.name}`} aria-describedby={`info-${f.id}`}>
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

          <button className="ghost" disabled={!used} onClick={() => { edit("box"); clear(); }}>Vaciar</button>

        </div>

        <div>
          <h3>Tu caja</h3>
          <ul className="list">
            <li>
              <span>Kraft x{size}</span>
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
                  <button className="qb" onClick={() => { edit("box"); removeOne(f.id); }} aria-label={`Quitar una tortica de ${f.name}`}>−</button>
                  <b>{n}</b>
                  <button className="qb" onClick={() => { edit("box"); add(f.id); }} disabled={full} aria-label={`Agregar una tortica de ${f.name}`}>+</button>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <button className="btn btn--fill" disabled={!full} onClick={addToCart}>
          Agregar al carrito
        </button>
        </>}
        {count > 0 && <Link className="btn" href="/carrito">Ver carrito ({count})</Link>}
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
