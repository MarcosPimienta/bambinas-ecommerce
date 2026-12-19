import { useState } from "react";
import Image from "next/image";
import {
  ArrowRight,
  ShoppingCart,
  Clock3,
  Wallet,
  CalendarDays,
  CakeSlice,
  CheckCircle2,
  MessageCircle,
  Plus,
  CreditCard,
  Info,
  MapPin,
  Truck,
  ZoomIn,
  Package,
} from "lucide-react";
import { asset } from "@/lib/asset";
import {
  price,
  total,
  shift,
  today,
  count,
  type Order,
  type Customer,
} from "./data";
import {
  useAdmin,
  Metric,
  Badge,
  Avatar,
  Tabs,
  Empty,
  itemList,
  seal,
} from "./ui";

function Stats() {
  const { day, orders, pending, plan } = useAdmin();
  return (
    <div className="metrics">
      <Metric
        label="Ventas confirmadas"
        value={
          <>
            {price(total(plan.paid))} <small>COP</small>
          </>
        }
        icon={Wallet}
      />
      <Metric
        label={day === today ? "Pedidos de hoy" : "Pedidos del día"}
        value={orders.length}
        icon={ShoppingCart}
        tone="sage"
      />
      <Metric
        label="Pagos por revisar"
        value={pending.length}
        icon={Clock3}
        tone="amber"
      />
    </div>
  );
}

function upcoming(paid: Order[]) {
  return paid.filter((o) => o.stage !== "Entregada");
}
function nextStage(o: Order) {
  return o.stage === "En cocina"
    ? "Lista"
    : o.stage === "Lista" && !o.pickup
      ? "En camino"
      : "Entregada";
}
function mode(o: Order) {
  return o.pickup ? "Recogida" : "Domicilio";
}
function Channel({ o }: { o: Order }) {
  return (
    <span className="inline">
      {o.bold ? <CreditCard /> : <MessageCircle color="#20813a" />}
      {o.bold ? "Bold" : "Transferencia"}
    </span>
  );
}
export function Summary() {
  const { db, plan, pending, person, day, go, setDay } = useAdmin();
  const [range, setRange] = useState(7);
  const points = Array.from({ length: range }, (_, i) => {
    const date = shift(day, i - range + 1);
    return {
      date,
      v: total(
        db.orders.filter((o) => o.date === date && o.pay === "Confirmado"),
      ),
      label:
        date === today
          ? "Hoy"
          : new Date(date + "T12:00:00").toLocaleDateString("es-CO", {
              weekday: "short",
            }),
    };
  });
  const scale =
    Math.max(1, Math.ceil(Math.max(...points.map((p) => p.v)) / 200000)) *
    200000;
  const percent = plan.needed ? Math.round((100 * plan.done) / plan.needed) : 0;
  const next = upcoming(plan.paid)
    .filter((o) => o.stage !== "En camino")
    .slice(0, 3);
  return (
    <>
      <Stats />
      <div className="split overview">
        <section className="card">
          <div className="line">
            <h2>Ventas de la semana</h2>
            <select
              aria-label="Periodo"
              value={range}
              onChange={(e) => setRange(+e.target.value)}
            >
              <option value={7}>Últimos 7 días</option>
              <option value={5}>Últimos 5 días</option>
              <option value={3}>Últimos 3 días</option>
            </select>
          </div>
          <div className="chart">
            {[5, 4, 3, 2, 1, 0].map((i) => (
              <span key={i}>{price((i * scale) / 5)}</span>
            ))}
            <div className="bars">
              {points.map((p) => (
                <button
                  key={p.date}
                  title={p.date + " · " + price(p.v)}
                  style={{ height: Math.max(1, (100 * p.v) / scale) + "%" }}
                  onClick={() => {
                    setDay(p.date);
                    go("Pagos");
                  }}
                >
                  <b>{price(p.v)}</b>
                  <small>{p.label}</small>
                </button>
              ))}
            </div>
          </div>
        </section>
        <section className="card stack">
          <h2>{day === today ? "Producción de hoy" : "Producción del día"}</h2>
          <div className="ringrow">
            <div
              className="ring"
              style={{
                background:
                  "conic-gradient(#205632 " + percent + "%, #e2edd6 0)",
              }}
            >
              <b>{percent}%</b>
            </div>
            <div>
              <strong>
                {plan.done} de {plan.needed}
              </strong>
              <p>torticas listas</p>
            </div>
          </div>
          <button className="outline" onClick={() => go("Producción")}>
            Ver producción <ArrowRight />
          </button>
        </section>
        <section className="card">
          <div className="line">
            <h2>Próximas entregas</h2>
            <button className="link" onClick={() => go("Entregas")}>
              Ver todas <ArrowRight />
            </button>
          </div>
          {next.map((o) => (
            <button
              className="row"
              key={o.id}
              onClick={() =>
                go(
                  "Entregas",
                  o.id,
                  o.stage === "Entregada" ? "Entregadas" : "",
                )
              }
            >
              <Avatar name={person(o.client).name} />
              <b className="grow">{person(o.client).name}</b>
              <span className="inline">
                <CalendarDays />
                {o.time}
              </span>
              <Badge>{mode(o)}</Badge>
            </button>
          ))}
          {!next.length && <Empty />}
        </section>
        <section className="card stack">
          <div className="line">
            <h2>Pagos por revisar</h2>
            <Badge>{String(pending.length)}</Badge>
          </div>
          {pending.slice(0, 2).map((o) => (
            <button
              className="row"
              key={o.id}
              onClick={() => go("Pedidos", o.id)}
            >
              <MessageCircle color="#20813a" />
              <b className="grow">
                {person(o.client).name} <small>#{o.id}</small>
              </b>
              <b>{price(o.price)}</b>
            </button>
          ))}
          {!pending.length && <Empty />}
          <button
            className="outline"
            onClick={() => go("Pagos", -1, "Por revisar")}
          >
            Revisar comprobantes <ArrowRight />
          </button>
        </section>
      </div>
    </>
  );
}

const paymentTabs = ["Todos", "Por revisar", "Confirmados", "Pendientes"];
function byPayment(orders: Order[], filter: string) {
  return orders.filter(
    (o) =>
      !filter ||
      filter === "Todos" ||
      filter === o.pay ||
      filter === o.pay + "s",
  );
}
export function Receipt({ o }: { o: Order }) {
  return (
    <div className="proof">
      <b>Transferencia · DEMO</b>
      <CheckCircle2 />
      <small>Comprobante simulado</small>
      <strong>{price(o.price)}</strong>
      <p>BAMBINAS</p>
      <small>
        {o.date} · Ref. {o.id}73
      </small>
    </div>
  );
}
export function Orders() {
  const { db, orders, filter, person, select, id, open, go, update } =
    useAdmin();
  const list = byPayment(orders, filter),
    o = list.find((a) => a.id === id) ?? list[0];
  const act = (m: "chat" | "receipt" | "review") => {
    select(o.id);
    open(m);
  };
  return (
    <>
      <Stats />
      <div className="split">
        <section className="card">
          <h2>Bandeja de pedidos</h2>
          <Tabs names={paymentTabs} />
          <div className="scroll">
            {list.map((a) => (
              <button
                key={a.id}
                className="row"
                aria-pressed={o === a}
                onClick={() => select(a.id)}
              >
                <Avatar name={person(a.client).name} />
                <div className="grow">
                  <b>{person(a.client).name}</b>
                  <small>
                    #{a.id} · {a.bold ? "Web · Bold" : "WhatsApp"}
                  </small>
                </div>
                <div className="right">
                  <b>{price(a.price)}</b>
                  <Badge>{a.pay}</Badge>
                </div>
              </button>
            ))}
            {!o && <Empty />}
          </div>
        </section>
        {o && (
          <section className="card stack detail">
            <div className="line">
              <h2>Pedido #{o.id}</h2>
              <Badge>{o.pay}</Badge>
            </div>
            <div className="row">
              <Avatar name={person(o.client).name} />
              <b className="grow">{person(o.client).name}</b>
              <button className="outline" onClick={() => act("chat")}>
                <MessageCircle />
                Abrir chat
              </button>
            </div>
            <div className="row">
              <Image
                src={asset("/img/sello-" + o.seal + ".webp")}
                width={72}
                height={72}
                alt=""
              />
              <div>
                <b>
                  Caja x{o.items.length} · {seal(db, o).name}
                </b>
                <p>{itemList(db, o)}</p>
                <small>
                  {mode(o)} · {o.time} · {o.date}
                </small>
              </div>
            </div>
            <h2>
              {o.pay === "Confirmado"
                ? "Pago confirmado"
                : o.bold
                  ? "Pago con Bold"
                  : "Verificar transferencia"}
            </h2>
            <div className="row">
              {!o.bold && o.pay !== "Pendiente" && (
                <button
                  className="preview"
                  onClick={() => act("receipt")}
                  aria-label="Ampliar comprobante"
                >
                  <Receipt o={o} />
                  <ZoomIn />
                </button>
              )}
              <div className="stack">
                <div>
                  Total del pedido
                  <strong className="amount">{price(o.price)}</strong>
                </div>
                <Channel o={o} />
                <small>
                  {o.bold
                    ? "Transacción de prueba"
                    : o.pay === "Pendiente"
                      ? "Esperando comprobante"
                      : "Comprobante recibido por WhatsApp"}
                </small>
              </div>
            </div>
            {o.pay === "Confirmado" ? (
              <button
                className="primary"
                onClick={() =>
                  go(
                    "Entregas",
                    o.id,
                    o.stage === "Entregada" ? "Entregadas" : "",
                  )
                }
              >
                Ver entrega · {o.stage}
                <ArrowRight />
              </button>
            ) : o.bold ? (
              <button
                className="primary"
                onClick={() =>
                  update({ ...o, pay: "Confirmado" }, "Pago Bold simulado")
                }
              >
                Simular aprobación de Bold
              </button>
            ) : o.pay === "Pendiente" ? (
              <button
                className="primary"
                onClick={() => update({ ...o, pay: "Por revisar" })}
              >
                Simular recepción del comprobante
              </button>
            ) : (
              <>
                <div className="alert amber">
                  <Info />
                  Confirma el abono en tu banco.
                </div>
                <div className="actions">
                  <button className="outline" onClick={() => act("chat")}>
                    Pedir aclaración
                  </button>
                  <button className="primary" onClick={() => act("review")}>
                    Confirmar pago
                  </button>
                </div>
              </>
            )}
          </section>
        )}
      </div>
    </>
  );
}

export function Production() {
  const { plan, db, open } = useAdmin();
  return (
    <>
      <div className="metrics">
        <Metric label="Torticas del día" icon={CakeSlice} value={plan.needed} />
        <Metric label="Listas" icon={CheckCircle2} value={plan.done} />
        <Metric
          label="Pendientes"
          tone="amber"
          icon={Clock3}
          value={plan.needed - plan.done}
        />
      </div>
      <div className="split overview">
        <section className="card">
          <div className="line">
            <h2>Torticas por sabor</h2>
            <b>{Math.round((plan.done * 100) / (plan.needed || 1))}%</b>
          </div>
          <progress value={plan.done} max={plan.needed || 1} />
          <table>
            <thead>
              <tr>
                <th>Sabor</th>
                <th>Total</th>
                <th>Listas</th>
                <th>Faltan</th>
              </tr>
            </thead>
            <tbody>
              {plan.rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <span className="inline">
                      <Image width={46} height={38} alt="" src={r.image} />
                      <b>{r.name}</b>
                    </span>
                  </td>
                  <td>{r.needed}</td>
                  <td>{r.done}</td>
                  <td>
                    <span className={"badge " + (r.left ? "amber" : "")}>
                      {r.left || "✓"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="card stack">
          <h2>Empaque</h2>
          <div className="row">
            <Image
              className="package"
              alt="Caja kraft"
              width={150}
              height={100}
              src={asset("/img/regalo-redondo.webp")}
            />
            <div className="grow">
              <h3>{plan.paid.length} cajas kraft</h3>
              {db.sizes.map((s) => (
                <div className="line" key={s.size}>
                  Caja x{s.size}
                  <b>
                    {plan.paid.filter((o) => o.items.length === s.size).length}
                  </b>
                </div>
              ))}
            </div>
          </div>
          <h2>Sellos redondos</h2>
          {db.seals.map((s) => (
            <div className="line" key={s.id}>
              <span className="inline">
                <i style={{ background: s.hex }} className="dot" />
                {s.name}
              </span>
              <b>{plan.paid.filter((o) => o.seal === s.id).length}</b>
            </div>
          ))}
          <p className="subtle">
            Capacidad diaria · {plan.needed} de {db.settings.capacity} torticas
          </p>
          <button
            className="primary"
            disabled={!plan.needed}
            onClick={() => open("progress")}
          >
            <Plus />
            Registrar avance
          </button>
        </section>
      </div>
    </>
  );
}
export function Delivery() {
  const { plan, filter, id, select, db, person, open, update, go } = useAdmin();
  const list = plan.paid.filter((o) =>
    filter === "Entregadas"
      ? o.stage === "Entregada"
      : o.stage !== "Entregada" &&
        (!filter || filter === "Activas" || filter === mode(o) + "s"),
  );
  const o = list.find((a) => a.id === id) ?? list[0];
  const missing =
    o && plan.rows.filter((r) => r.done - r.min < count(o.items, r.id));
  return (
    <>
      <div className="metrics">
        <Metric
          icon={CalendarDays}
          label="Programadas"
          value={plan.paid.length}
        />
        <Metric
          icon={Truck}
          tone="amber"
          label="En camino"
          value={plan.paid.filter((a) => a.stage === "En camino").length}
        />
        <Metric
          icon={CheckCircle2}
          label="Entregadas"
          value={plan.paid.length - upcoming(plan.paid).length}
        />
      </div>
      <div className="split">
        <section className="card">
          <h2>Agenda del día</h2>
          <Tabs names={["Activas", "Domicilios", "Recogidas", "Entregadas"]} />
          <div className="scroll">
            {list.map((a) => (
              <button
                key={a.id}
                className="row"
                aria-pressed={o === a}
                onClick={() => select(a.id)}
              >
                <b>{a.time}</b>
                <div className="grow">
                  {person(a.client).name}{" "}
                  <small>
                    #{a.id} · {mode(a)}
                  </small>
                  <span className="print-route">
                    {person(a.client).phone} ·{" "}
                    {a.pickup
                      ? "Recogida"
                      : a.address + " · " + (a.driver || "Sin asignar")}{" "}
                    · {a.note}
                    <br />
                    Caja x{a.items.length} · {seal(db, a).name} ·{" "}
                    {itemList(db, a)}
                  </span>
                </div>
                <Badge>{a.stage}</Badge>
              </button>
            ))}
            {!o && <Empty />}
          </div>
        </section>
        {o && (
          <section className="card stack detail">
            <div className="line">
              <h2>
                {mode(o)} #{o.id}
              </h2>
              <Badge>Pagado</Badge>
            </div>
            <div className="row">
              <Avatar name={person(o.client).name} />
              <b className="grow">{person(o.client).name}</b>
              <button
                className="outline"
                onClick={() => {
                  select(o.id);
                  open("chat");
                }}
              >
                <MessageCircle />
                Abrir chat
              </button>
            </div>
            {!o.pickup && (
              <>
                <div className="map">
                  <svg viewBox="0 0 460 140" aria-label="Ruta ilustrativa">
                    <path
                      d="M195 -20 Q140 60 235 160"
                      fill="none"
                      stroke="#b7dbed"
                      strokeWidth="17"
                    />
                    <path
                      d="M45 108H150V70H286V29H395"
                      stroke="#215334"
                      strokeWidth="4"
                      strokeDasharray="8 5"
                      fill="none"
                    />
                    <circle cx="45" cy="108" r="10" fill="#215334" />
                    <circle cx="395" cy="29" r="10" fill="#215334" />
                  </svg>
                  <small>Ruta de ejemplo · {db.settings.city}</small>
                </div>
                <b className="inline">
                  <MapPin />
                  {o.address}
                </b>
              </>
            )}
            <p>{o.note}</p>
            <b className="inline">
              <Package />
              Caja x{o.items.length} · {seal(db, o).name}
            </b>
            <p>{itemList(db, o)}</p>
            {!o.pickup && o.stage !== "Entregada" && (
              <label>
                Repartidor
                <select
                  value={o.driver}
                  onChange={(e) => update({ ...o, driver: e.target.value })}
                >
                  <option value="">Sin asignar</option>
                  {Array.from(
                    new Set([
                      ...db.settings.drivers.split(",").map((n) => n.trim()),
                      o.driver,
                    ]),
                  )
                    .filter(Boolean)
                    .map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                </select>
              </label>
            )}
            {o.stage === "En cocina" && missing.length ? (
              <button className="outline" onClick={() => go("Producción")}>
                Falta preparar {missing.map((r) => r.name).join(", ")}{" "}
                <ArrowRight />
              </button>
            ) : (
              o.stage !== "Entregada" && (
                <button
                  className="primary"
                  disabled={!o.pickup && !o.driver && o.stage === "Lista"}
                  onClick={() =>
                    update({ ...o, stage: nextStage(o) }, "Entrega actualizada")
                  }
                >
                  Marcar como {nextStage(o).toLowerCase()}
                </button>
              )
            )}
          </section>
        )}
      </div>
    </>
  );
}
export function exportPayments(
  orders: Order[],
  person: (n: number) => Customer,
) {
  const rows = orders.map((o) => [
    o.id,
    o.date,
    person(o.client).name,
    o.bold ? "Bold" : "Transferencia",
    o.price,
    o.pay,
  ]);
  const csv =
    "\uFEFFPedido;Fecha;Cliente;Medio;Monto COP;Estado\n" +
    rows
      .map((r) =>
        r
          .map(
            (v) =>
              '"' +
              String(v)
                .replace(/^([\s=+@-])/, "'$1")
                .replaceAll('"', '""') +
              '"',
          )
          .join(";"),
      )
      .join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "pagos-" + orders[0].date + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function Payments() {
  const { plan, orders, pending, filter, go, person } = useAdmin();
  const [page, setPage] = useState(0);
  const list = byPayment(orders, filter),
    last = Math.max(0, Math.ceil(list.length / 6) - 1),
    current = Math.min(page, last);
  return (
    <>
      <div className="metrics">
        <Metric
          icon={Wallet}
          label="Total confirmado"
          value={price(total(plan.paid))}
        />
        <Metric
          icon={MessageCircle}
          label="Transferencias"
          value={price(total(plan.paid.filter((o) => !o.bold)))}
        />
        <Metric
          icon={CreditCard}
          tone="pink"
          label="Bold"
          value={price(total(plan.paid.filter((o) => o.bold)))}
        />
      </div>
      {pending.length > 0 && (
        <div className="alert amber">
          <Clock3 />
          <b className="grow">{pending.length} por revisar</b>
          <button
            className="primary"
            onClick={() => go("Pedidos", pending[0].id, "Por revisar")}
          >
            Revisar ahora <ArrowRight />
          </button>
        </div>
      )}
      <section className="card">
        <h2>Movimientos</h2>
        <div onClick={() => setPage(0)}>
          <Tabs names={paymentTabs} />
        </div>
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                {[
                  "Pedido",
                  "Cliente",
                  "Medio",
                  "Monto",
                  "Estado",
                  "Acción",
                ].map((s) => (
                  <th key={s}>{s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.slice(current * 6, current * 6 + 6).map((o) => (
                <tr key={o.id}>
                  <td>#{o.id}</td>
                  <td>
                    <b>{person(o.client).name}</b>
                  </td>
                  <td>
                    <Channel o={o} />
                  </td>
                  <td>{price(o.price)}</td>
                  <td>
                    <Badge>{o.pay}</Badge>
                  </td>
                  <td>
                    <button
                      className="outline"
                      onClick={() => go("Pedidos", o.id)}
                    >
                      {o.pay === "Por revisar"
                        ? "Ver comprobante"
                        : "Ver detalle"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!list.length && <Empty />}
        <div className="line pager">
          <span>{list.length} movimientos</span>
          <div className="actions">
            <button
              className="outline"
              disabled={!current}
              onClick={() => setPage(current - 1)}
            >
              Anterior
            </button>
            {current + 1} / {last + 1}
            <button
              className="outline"
              disabled={current === last}
              onClick={() => setPage(current + 1)}
            >
              Siguiente
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
