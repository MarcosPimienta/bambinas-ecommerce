import { useState, type ReactNode } from "react";
import Image from "next/image";
import { Minus, Plus } from "lucide-react";
import { demo, today, price, count, matches, type Order } from "./data";
import { useAdmin, Dialog, itemList } from "./ui";
import { Receipt } from "./Operations";

function Form({
  children,
  submit,
  label = "Guardar",
}: {
  children: ReactNode;
  submit: (data: FormData) => void;
  label?: string;
}) {
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        submit(new FormData(e.currentTarget));
      }}
    >
      {children}
      <button className="primary">{label}</button>
    </form>
  );
}
function NewOrder() {
  const { db, day, save, go, plan } = useAdmin();
  const [client, setClient] = useState(db.customers[0].id),
    [pickup, pick] = useState(true),
    [items, setItems] = useState<string[]>([]);
  const [box, choose] = useState(db.sizes.find((s) => s.active)!);
  const { settings: s } = db;
  const seals = db.seals.filter((p) => p.active);
  if (!seals.length || !db.flavors.some((f) => f.active))
    return <p>Activa al menos un sabor y un sello en el catálogo.</p>;
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget),
          bold = fd.get("channel") === "bold";
        const o: Order = {
          id: db.orders[0].id + 1,
          client,
          date: day,
          time: String(fd.get("time")),
          items,
          seal: String(fd.get("seal")),
          price: box.price,
          bold,
          pay: bold ? "Pendiente" : "Por revisar",
          pickup,
          address: String(fd.get("address") || ""),
          note: String(fd.get("note")),
          driver: "",
          stage: "En cocina",
          messages: [],
        };
        save({ orders: [o, ...db.orders] }, "Pedido creado");
        go("Pedidos", o.id);
      }}
    >
      <p className="subtle">Demo · {day} · Usa datos ficticios.</p>
      <label>
        Cliente
        <select value={client} onChange={(e) => setClient(+e.target.value)}>
          {db.customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <div className="split">
        <label>
          Caja
          <select
            value={box.size}
            onChange={(e) => {
              choose(db.sizes.find((b) => b.size === +e.target.value)!);
              setItems(items.slice(0, +e.target.value));
            }}
          >
            {db.sizes
              .filter((b) => b.active)
              .map((b) => (
                <option key={b.size} value={b.size}>
                  Caja x{b.size} · {price(b.price)}
                </option>
              ))}
          </select>
        </label>
        <label>
          Sello
          <select name="seal">
            {seals.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <b>
        Sabores · {items.length} de {box.size}
      </b>
      <div>
        {db.flavors
          .filter((f) => f.active)
          .map((f) => (
            <div className="line counter" key={f.id}>
              <span className="inline">
                <Image alt="" src={f.image} width={39} height={32} />
                {f.name}
              </span>
              <span className="actions">
                <button
                  type="button"
                  className="outline"
                  aria-label={"Quitar " + f.name}
                  disabled={!items.includes(f.id)}
                  onClick={() =>
                    setItems(items.filter((_, i) => i !== items.indexOf(f.id)))
                  }
                >
                  <Minus />
                </button>
                {count(items, f.id)}
                <button
                  className="outline"
                  type="button"
                  aria-label={"Agregar " + f.name}
                  disabled={items.length >= box.size}
                  onClick={() => setItems([...items, f.id])}
                >
                  <Plus />
                </button>
              </span>
            </div>
          ))}
      </div>
      <div className="split">
        <label>
          Entrega
          <select onChange={(e) => pick(e.target.value === "Recogida")}>
            <option>Recogida</option>
            <option>Domicilio</option>
          </select>
        </label>
        <label>
          Hora
          <input
            required
            name="time"
            type="time"
            min={s.open}
            max={s.close}
            defaultValue={s.close}
          />
        </label>
      </div>
      {!pickup && (
        <label>
          Dirección · {s.zone}
          <input
            required
            key={client}
            name="address"
            defaultValue={db.customers.find((c) => c.id === client)?.address}
          />
        </label>
      )}
      <label>
        Notas
        <input name="note" />
      </label>
      <label>
        Canal de prueba
        <select name="channel">
          {s.wa && <option value="wa">WhatsApp · Comprobante simulado</option>}
          {s.bold && <option value="bold">Web · Bold pendiente</option>}
        </select>
      </label>
      {plan.needed + box.size > s.capacity && (
        <p className="alert amber">
          Al confirmar se superará la capacidad diaria.
        </p>
      )}
      <button className="primary" disabled={items.length !== box.size}>
        Crear pedido · {price(box.price)}
      </button>
    </form>
  );
}
function SearchResults() {
  const { db, query, search, setDay, go } = useAdmin();
  const results = [
    ...db.orders
      .filter((o) => matches("#" + o.id, query))
      .map((o) => (
        <button
          key={o.id}
          className="row"
          onClick={() => {
            setDay(o.date);
            go("Pedidos", o.id);
          }}
        >
          Pedido #{o.id} · {o.date}
        </button>
      )),
    ...db.customers
      .filter((c) => matches(c.name + c.phone, query))
      .map((c) => (
        <button
          key={"c" + c.id}
          className="row"
          onClick={() => go("Clientes", c.id)}
        >
          {c.name}
        </button>
      )),
    ...db.flavors
      .map((f, i) =>
        matches(f.name, query) ? (
          <button key={f.id} className="row" onClick={() => go("Catálogo", i)}>
            {f.name}
          </button>
        ) : null,
      )
      .filter(Boolean),
  ];
  return (
    <>
      <input
        aria-label="Buscar"
        placeholder="Pedido, cliente o sabor"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      {query && (results.length ? results.slice(0, 12) : <p>Sin resultados</p>)}
    </>
  );
}
export function Forms() {
  const {
    modal,
    db,
    save,
    order: o,
    update,
    client,
    id,
    plan,
    day,
    setDay,
    go,
    draft,
    pending,
    person,
  } = useAdmin();
  const text = (d: FormData, k: string) => String(d.get(k) ?? "").trim();
  if (modal === "order")
    return (
      <Dialog title="Nuevo pedido">
        <NewOrder />
      </Dialog>
    );
  if (modal === "search")
    return (
      <Dialog title="Buscar">
        <SearchResults />
      </Dialog>
    );
  if (modal === "notifications")
    return (
      <Dialog title="Notificaciones">
        <p>{pending.length} comprobantes por revisar</p>
        {pending.map((a) => (
          <button
            className="row"
            key={a.id}
            onClick={() => go("Pedidos", a.id)}
          >
            #{a.id} · {person(a.client).name} · {price(a.price)}
          </button>
        ))}
      </Dialog>
    );
  if (modal === "receipt")
    return (
      <Dialog title={"Comprobante #" + o.id}>
        <Receipt o={o} />
      </Dialog>
    );
  if (modal === "review")
    return (
      <Dialog title="Confirmar pago">
        <Form
          label="Confirmar y enviar a producción"
          submit={() => {
            update({ ...o, pay: "Confirmado" }, "Pedido confirmado");
            go("Pedidos", o.id);
          }}
        >
          <p>
            Pedido #{o.id} · {price(o.price)}
          </p>
          <p>{itemList(db, o)}</p>
          <label className="inline">
            <input type="checkbox" required />
            Verifiqué el abono en el banco de prueba.
          </label>
          {plan.needed + o.items.length > db.settings.capacity && (
            <p className="alert amber">
              Este pedido supera la capacidad del día.
            </p>
          )}
        </Form>
      </Dialog>
    );
  if (modal === "chat") {
    const target = db.customers.some((c) => c.id === id)
      ? client
      : person(o.client);
    const current =
      id === target.id ? db.orders.find((a) => a.client === target.id) : o;
    return (
      <Dialog title={"WhatsApp · " + target.name}>
        <p>Simulación local. No se enviarán mensajes.</p>
        {current ? (
          <Form
            label="Simular envío"
            submit={(d) =>
              update(
                {
                  ...current,
                  messages: [...current.messages, text(d, "message")],
                },
                "Mensaje guardado en la demo",
              )
            }
          >
            <p>Pedido #{current.id}</p>
            {current.messages.map((m, i) => (
              <p className="alert sage" key={i}>
                {m}
              </p>
            ))}
            <textarea
              name="message"
              aria-label="Mensaje"
              required
              defaultValue={
                current.pay === "Por revisar"
                  ? "Hola, ¿podrías confirmar la referencia de la transferencia?"
                  : ""
              }
            />
          </Form>
        ) : (
          <p>Aún no hay pedidos para este cliente.</p>
        )}
      </Dialog>
    );
  }
  if (modal === "progress")
    return (
      <Dialog title="Registrar avance">
        <Form
          submit={(d) =>
            save(
              {
                progress: {
                  ...db.progress,
                  [day]: Object.fromEntries(
                    plan.rows.map((r) => [r.id, Number(d.get(r.id))]),
                  ),
                },
              },
              "Producción actualizada",
            )
          }
        >
          <p>
            Actualiza las unidades listas del día, incluyendo las ya
            despachadas.
          </p>
          {plan.rows
            .filter((r) => r.needed)
            .map((r) => (
              <label key={r.id} className="line">
                {r.name}
                <span className="inline">
                  <input
                    type="number"
                    name={r.id}
                    required
                    min={r.min}
                    max={r.needed}
                    defaultValue={r.done}
                  />{" "}
                  de {r.needed}
                </span>
              </label>
            ))}
        </Form>
      </Dialog>
    );
  if (modal === "customer") {
    const c = id < 0 ? undefined : client;
    return (
      <Dialog title={c ? "Editar cliente" : "Nuevo cliente"}>
        <Form
          submit={(d) => {
            const row = {
              id: c?.id ?? Math.max(...db.customers.map((a) => a.id)) + 1,
              name: text(d, "name"),
              phone: text(d, "phone"),
              address: text(d, "address"),
            };
            save({
              customers: c
                ? db.customers.map((p) => (p === c ? row : p))
                : [row, ...db.customers],
            });
            go("Clientes", row.id);
          }}
        >
          <label>
            Nombre
            <input
              required
              pattern=".*\S.*"
              name="name"
              defaultValue={c?.name}
            />
          </label>
          <label>
            WhatsApp
            <input type="tel" name="phone" required defaultValue={c?.phone} />
          </label>
          <label>
            Dirección
            <input name="address" defaultValue={c?.address} />
          </label>
        </Form>
      </Dialog>
    );
  }
  if (modal === "flavor")
    return (
      <Dialog title={draft ? "Editar sabor" : "Nuevo sabor"}>
        <Form
          submit={(d) => {
            const f = {
              id: draft?.id ?? "extra-" + db.flavors.length,
              name: text(d, "name"),
              description: text(d, "description"),
              image: draft?.image ?? db.flavors[8].image,
              active: draft?.active ?? true,
            };
            save({
              flavors: draft
                ? db.flavors.map((a) => (a === draft ? f : a))
                : [...db.flavors, f],
            });
            go(
              "Catálogo",
              draft ? db.flavors.indexOf(draft) : db.flavors.length,
            );
          }}
        >
          <label>
            Nombre
            <input
              name="name"
              required
              pattern=".*\S.*"
              defaultValue={draft?.name}
            />
          </label>
          <label>
            Descripción
            <textarea
              required
              name="description"
              defaultValue={draft?.description}
            />
          </label>
          {!draft && (
            <small>
              La demo usa la imagen de vainilla para sabores nuevos.
            </small>
          )}
        </Form>
      </Dialog>
    );
  if (modal === "team")
    return (
      <Dialog title="Usuario de prueba">
        <Form
          submit={(d) =>
            save({
              team: [
                ...db.team,
                { name: text(d, "name"), role: text(d, "role") },
              ],
            })
          }
        >
          <label>
            Nombre
            <input required name="name" />
          </label>
          <label>
            Rol
            <select name="role">
              <option>Ventas</option>
              <option>Cocina</option>
              <option>Reparto</option>
            </select>
          </label>
        </Form>
      </Dialog>
    );
  return (
    <Dialog title="Restablecer demo">
      <p>Se perderán los cambios de prueba en este navegador.</p>
      <button
        className="primary"
        onClick={() => {
          save(demo(), "Demo restablecida");
          setDay(today);
          go("Resumen");
        }}
      >
        Restablecer datos
      </button>
    </Dialog>
  );
}
