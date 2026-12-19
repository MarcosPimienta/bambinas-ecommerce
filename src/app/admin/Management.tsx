import { useState } from "react";
import Image from "next/image";
import {
  Pencil,
  MessageCircle,
  Clock3,
  Store,
  Plus,
  Search,
} from "lucide-react";
import { asset } from "@/lib/asset";
import { price, total, matches, count, dateLabel } from "./data";
import { useAdmin, Avatar, Badge, Tabs, Toggle, Empty } from "./ui";

export function Customers() {
  const { db, go, open, id, select, setDay } = useAdmin();
  const [q, find] = useState("");
  const list = db.customers.filter((c) => matches(c.name + c.phone, q));
  const c = list.find((c) => c.id === id) ?? list[0];
  const history = db.orders.filter((o) => o.client === c?.id),
    paid = history.filter((o) => o.pay === "Confirmado");
  const items = paid.flatMap((o) => o.items);
  const favorites = db.flavors
    .filter((f) => items.includes(f.id))
    .sort((a, b) => count(items, b.id) - count(items, a.id))
    .slice(0, 3);
  return (
    <div className="split directory">
      <section className="card">
        <h2>Directorio</h2>
        <label className="searchfield">
          <Search />
          <input
            placeholder="Buscar por nombre o celular"
            value={q}
            onChange={(e) => find(e.target.value)}
          />
        </label>
        <div className="scroll">
          {list.map((p) => (
            <button
              key={p.id}
              className="row"
              aria-pressed={p === c}
              onClick={() => select(p.id)}
            >
              <Avatar name={p.name} />
              <div className="grow">
                <b>{p.name}</b>
                <small>{p.phone}</small>
              </div>
              {db.orders.filter((o) => o.client === p.id).length} pedidos
            </button>
          ))}
          {!c && <Empty />}
        </div>
      </section>
      {c && (
        <section className="card stack detail">
          <div className="row">
            <Avatar name={c.name} />
            <div className="grow">
              <h2>{c.name}</h2>
              {c.phone}
              <small>{c.address}</small>
            </div>
            <button
              className="outline"
              aria-label="WhatsApp"
              onClick={() => {
                select(c.id);
                open("chat");
              }}
            >
              <MessageCircle />
            </button>
            <button
              className="outline"
              aria-label="Editar cliente"
              onClick={() => {
                select(c.id);
                open("customer");
              }}
            >
              <Pencil />
            </button>
          </div>
          <div className="split">
            <div className="card">
              Pedidos<h2>{history.length}</h2>
            </div>
            <div className="card">
              Total comprado<h2>{price(total(paid))}</h2>
            </div>
          </div>
          {favorites.length > 0 && (
            <>
              <h2>Sabores favoritos</h2>
              <div className="favorites">
                {favorites.map((f) => (
                  <div key={f.id}>
                    <Image width={120} height={90} src={f.image} alt="" />
                    {f.name}
                  </div>
                ))}
              </div>
            </>
          )}
          <h2>Historial de pedidos</h2>
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>Pedido</th>
                  <th>Fecha</th>
                  <th>Monto</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {history.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <button
                        className="link"
                        onClick={() => {
                          setDay(o.date);
                          go("Pedidos", o.id);
                        }}
                      >
                        #{o.id}
                      </button>
                    </td>
                    <td>{dateLabel(o.date)}</td>
                    <td>{price(o.price)}</td>
                    <td>
                      <Badge>{o.pay === "Confirmado" ? o.stage : o.pay}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!history.length && <Empty />}
        </section>
      )}
    </div>
  );
}
export function Catalog() {
  const { db, save, filter, edit, id } = useAdmin();
  const [prices, setPrices] = useState(db.sizes);
  return (
    <>
      <Tabs names={["Sabores", "Cajas y precios", "Sellos"]} />
      {filter === "Cajas y precios" ? (
        <form
          className="card stack"
          onSubmit={(e) => {
            e.preventDefault();
            save({ sizes: prices });
          }}
        >
          <h2>Precios por caja · COP</h2>
          {prices.map((s, i) => (
            <div className="line" key={s.size}>
              <b>Caja x{s.size}</b>
              <input
                aria-label={"Precio caja " + s.size}
                required
                type="number"
                min={1}
                value={s.price || ""}
                onChange={(e) =>
                  setPrices(
                    prices.map((p) =>
                      p === s ? { ...s, price: +e.target.value } : p,
                    ),
                  )
                }
              />
              <Toggle
                label={"Caja " + s.size}
                on={s.active}
                change={() =>
                  setPrices(
                    prices.map((p, j) =>
                      i === j ? { ...p, active: !p.active } : p,
                    ),
                  )
                }
              />
            </div>
          ))}
          <button className="primary" disabled={!prices.some((p) => p.active)}>
            Guardar precios
          </button>
        </form>
      ) : filter === "Sellos" ? (
        <div className="grid">
          {db.seals.map((s) => (
            <section className="card stack" key={s.id}>
              <Image
                alt=""
                width={112}
                height={112}
                src={asset("/img/sello-" + s.id + ".webp")}
              />
              <div className="line">
                {s.name}
                <Toggle
                  label={s.name}
                  on={s.active}
                  change={() =>
                    save({
                      seals: db.seals.map((p) =>
                        p === s ? { ...p, active: !p.active } : p,
                      ),
                    })
                  }
                />
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="grid">
          {db.flavors.map((f, i) => (
            <section
              className={"card flavor " + (i === id ? "selected" : "")}
              key={f.id}
            >
              <Image width={156} height={190} alt="" src={f.image} />
              <div className="stack">
                <h3>{f.name}</h3>
                <div className="line">
                  {f.active ? "Disponible" : "Pausado"}
                  <Toggle
                    label={f.name}
                    on={f.active}
                    change={() =>
                      save({
                        flavors: db.flavors.map((p) =>
                          p === f ? { ...p, active: !p.active } : p,
                        ),
                      })
                    }
                  />
                </div>
                <button className="link" onClick={() => edit(f)}>
                  <Pencil />
                  Editar
                </button>
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
export function Preferences() {
  const { db, save, filter, open } = useAdmin();
  const [s, set] = useState(db.settings);
  function field(
    k:
      | "name"
      | "city"
      | "phone"
      | "open"
      | "close"
      | "capacity"
      | "zone"
      | "drivers",
    label: string,
    type = "text",
  ) {
    return (
      <label>
        {label}
        <input
          required
          type={type}
          min={type === "number" ? 1 : undefined}
          value={s[k]}
          onChange={(e) =>
            set({
              ...s,
              [k]: type === "number" ? +e.target.value : e.target.value,
            })
          }
        />
      </label>
    );
  }
  return (
    <>
      <Tabs
        names={["General", "Usuarios y permisos", "Entregas", "Integraciones"]}
      />
      {filter === "Usuarios y permisos" ? (
        <section className="card stack">
          <h2>Equipo de prueba</h2>
          {db.team.map((p, i) => (
            <div key={i} className="row">
              <Avatar name={p.name} />
              <b className="grow">{p.name}</b>
              <select
                aria-label={"Rol de " + p.name}
                disabled={!i}
                value={p.role}
                onChange={(e) =>
                  save({
                    team: db.team.map((a) =>
                      a === p ? { ...a, role: e.target.value } : a,
                    ),
                  })
                }
              >
                {["Administrador", "Cocina", "Ventas", "Reparto"].map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </div>
          ))}
          <button className="outline" onClick={() => open("team")}>
            <Plus />
            Agregar usuario de prueba
          </button>
          <small>
            Los roles son ilustrativos. No se crean cuentas ni se restringe el
            acceso.
          </small>
        </section>
      ) : (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            save({ settings: s });
          }}
        >
          {filter === "Entregas" ? (
            <section className="card stack">
              <h2>Distribución</h2>
              {field("zone", "Zona de entrega")}
              {field("drivers", "Repartidores separados por comas")}
            </section>
          ) : filter === "Integraciones" ? (
            <section className="card stack">
              <h2>Canales de venta simulados</h2>
              <p>
                Disponibles para nuevos pedidos de prueba. No se envían mensajes
                ni se cobran pagos.
              </p>
              <div className="line">
                WhatsApp Business · Transferencias
                <Toggle
                  label="WhatsApp"
                  on={s.wa}
                  change={() => set({ ...s, wa: !s.wa })}
                />
              </div>
              <div className="line">
                Bold · Pagos en línea
                <Toggle
                  label="Bold"
                  on={s.bold}
                  change={() => set({ ...s, bold: !s.bold })}
                />
              </div>
            </section>
          ) : (
            <div className="split">
              <section className="card stack">
                <h2 className="inline">
                  <Store />
                  Datos del negocio
                </h2>
                {field("name", "Nombre comercial")}
                {field("city", "Ciudad")}
                {field("phone", "WhatsApp")}
                <label>
                  Moneda
                  <input value="COP · Peso colombiano" readOnly />
                </label>
                <label>
                  Zona horaria
                  <input value="Bogotá (UTC−5)" readOnly />
                </label>
              </section>
              <div className="stack">
                <section className="card stack">
                  <h2 className="inline">
                    <Clock3 />
                    Operación
                  </h2>
                  <div className="split">
                    {field("open", "Apertura", "time")}
                    {field("close", "Cierre", "time")}
                  </div>
                  {field("capacity", "Capacidad diaria de torticas", "number")}
                  <p>Solo los pedidos confirmados pasan a producción.</p>
                </section>
                <section className="card stack">
                  <h2>Demo local</h2>
                  <p>
                    Los cambios se guardan en este navegador. Usa datos
                    ficticios.
                  </p>
                  <button
                    type="button"
                    className="outline"
                    onClick={() => open("reset")}
                  >
                    Restablecer demo
                  </button>
                </section>
              </div>
            </div>
          )}
          {s.open >= s.close || (!s.wa && !s.bold) ? (
            <p>Revisa el horario y activa al menos un canal.</p>
          ) : (
            <button className="primary">Guardar cambios</button>
          )}
        </form>
      )}
    </>
  );
}
