"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { cartCount, useCart, type CartItem } from "@/store/cart";
import { useCartHydrated } from "@/store/useCartHydrated";
import { ItemThumb, itemTitle, itemDetail } from "./Item";

type Delivery = "domicilio" | "recogida";
type Errors = Partial<Record<"name" | "phone" | "email" | "address" | "date", string>>;

/** Local date as YYYY-MM-DD, offset by `days`. */
function localDate(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function validate(data: FormData, delivery: Delivery): Errors {
  const e: Errors = {};
  const v = (k: string) => String(data.get(k) ?? "").trim();
  if (v("name").length < 2) e.name = "Escribe tu nombre.";
  if (!/^[0-9 +()-]{7,}$/.test(v("phone"))) e.phone = "Escribe un número de celular válido.";
  if (!/^\S+@\S+\.\S+$/.test(v("email"))) e.email = "Escribe un correo válido.";
  if (delivery === "domicilio" && v("address").length < 5) e.address = "Escribe la dirección de entrega.";
  if (!v("date") || v("date") < localDate(1)) e.date = "Elige una fecha desde mañana.";
  return e;
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="field" htmlFor={id}>
      {label}
      {children}
      {error && <span className="field__err" id={`${id}-err`}>{error}</span>}
    </label>
  );
}

function OrderLines({ items }: { items: CartItem[] }) {
  return (
    <>
      {items.map((it) => (
        <div key={it.id} style={{ alignItems: "center" }}>
          <span style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <ItemThumb item={it} />
            <span>
              {it.qty} × {itemTitle(it)}
              <br />
              <small className="muted">{itemDetail(it)}</small>
            </span>
          </span>
        </div>
      ))}
    </>
  );
}

export function CheckoutForm() {
  const hydrated = useCartHydrated();
  const { items, clear } = useCart();
  const [delivery, setDelivery] = useState<Delivery>("domicilio");
  const [errors, setErrors] = useState<Errors>({});
  const [done, setDone] = useState<{ code: string; name: string; items: CartItem[]; delivery: Delivery; date: string } | null>(null);

  if (!hydrated) return <p className="muted">Cargando…</p>;

  if (done)
    return (
      <div className="card empty" role="status">
        <p className="script" style={{ fontSize: 40 }}>¡Gracias, {done.name}!</p>
        <p>
          Pedido de prueba <b>{done.code}</b> · {done.delivery === "domicilio" ? "Domicilio" : "Recogida"} el {done.date}
        </p>
        <div className="summary" style={{ width: "min(100%, 460px)", textAlign: "left" }}>
          <OrderLines items={done.items} />
        </div>
        <p className="note">Esta es una maqueta: no se hizo ningún cobro ni se envió el pedido.</p>
        <Link className="btn btn--fill" href="/">Volver al inicio</Link>
      </div>
    );

  if (items.length === 0)
    return (
      <div className="card empty">
        <p className="muted">Tu carrito está vacío.</p>
        <Link className="btn btn--fill" href="/#arma">Arma tu caja</Link> <Link className="btn" href="/#panaderia">Ver panes</Link>
      </div>
    );

  const submit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const data = new FormData(ev.currentTarget);
    const errs = validate(data, delivery);
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = Object.keys(errs)[0];
      document.getElementById(first)?.focus();
      return;
    }
    const code = `BMB-${Math.floor(1000 + Math.random() * 9000)}`;
    setDone({ code, name: String(data.get("name")).trim().split(" ")[0], items, delivery, date: String(data.get("date")) });
    clear();
  };

  const err = (k: keyof Errors) => (errors[k] ? { "aria-invalid": true, "aria-describedby": `${k}-err` } : {});

  return (
    <div className="cols">
      <form className="form" onSubmit={submit} noValidate>
        <fieldset>
          <legend>Tus datos</legend>
          <Field id="name" label="Nombre completo" error={errors.name}>
            <input id="name" name="name" autoComplete="name" {...err("name")} />
          </Field>
          <div className="two">
            <Field id="phone" label="Celular (WhatsApp)" error={errors.phone}>
              <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" {...err("phone")} />
            </Field>
            <Field id="email" label="Correo" error={errors.email}>
              <input id="email" name="email" type="email" autoComplete="email" {...err("email")} />
            </Field>
          </div>
        </fieldset>

        <fieldset>
          <legend>Entrega</legend>
          <div className="choice" role="radiogroup" aria-label="Tipo de entrega">
            <label>
              <input type="radio" name="delivery" value="domicilio" checked={delivery === "domicilio"} onChange={() => setDelivery("domicilio")} />
              <span>Domicilio<small>Te la llevamos a casa. El costo se confirma por WhatsApp.</small></span>
            </label>
            <label>
              <input type="radio" name="delivery" value="recogida" checked={delivery === "recogida"} onChange={() => setDelivery("recogida")} />
              <span>Recoger en tienda<small>Punto de recogida por definir.</small></span>
            </label>
          </div>
          {delivery === "domicilio" && (
            <div className="two">
              <Field id="address" label="Dirección" error={errors.address}>
                <input id="address" name="address" autoComplete="street-address" {...err("address")} />
              </Field>
              <Field id="hood" label="Barrio (opcional)">
                <input id="hood" name="hood" />
              </Field>
            </div>
          )}
          <Field id="date" label="Fecha de entrega" error={errors.date}>
            <input id="date" name="date" type="date" min={localDate(1)} defaultValue={localDate(1)} {...err("date")} />
          </Field>
          <Field id="notes" label="Mensaje para la tarjeta (opcional)">
            <textarea id="notes" name="notes" maxLength={200} />
          </Field>
        </fieldset>

        <fieldset>
          <legend>Pago</legend>
          <p className="muted">
            Aquí irá el pago en línea (por ejemplo Wompi o Mercado Pago). En esta maqueta el pedido se confirma sin cobro.
          </p>
        </fieldset>

        <button className="btn btn--fill" type="submit">Confirmar pedido de prueba</button>
      </form>

      <aside className="card summary" aria-label="Tu pedido">
        <h2 style={{ fontSize: 16, fontWeight: 600 }}>Tu pedido ({cartCount(items)})</h2>
        <OrderLines items={items} />
        <div className="total"><span>Total</span><span>Por definir</span></div>
        <Link href="/carrito">Editar carrito</Link>
      </aside>
    </div>
  );
}
