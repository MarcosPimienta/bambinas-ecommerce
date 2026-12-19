"use client";
import { useState, useEffect } from "react";
import {
  House,
  ShoppingCart,
  ChefHat,
  Truck,
  Users,
  CakeSlice,
  CreditCard,
  Settings,
  Bell,
  Search,
  Menu,
  Plus,
  Printer,
  Download,
  X,
  CalendarDays,
  ChevronDown,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import {
  demo,
  production,
  today,
  screens,
  dateLabel,
  type Screen,
  type Flavor,
  type Order,
  type Data,
} from "./data";
import { Context, type Modal } from "./ui";
import {
  Summary,
  Production,
  Orders,
  Payments,
  Delivery,
  exportPayments,
} from "./Operations";
import { Customers, Catalog, Preferences } from "./Management";
import { Forms } from "./Forms";
import "./admin.css";
const icons = [
  House,
  ShoppingCart,
  ChefHat,
  Truck,
  Users,
  CakeSlice,
  CreditCard,
  Settings,
];
const views = [
  Summary,
  Orders,
  Production,
  Delivery,
  Customers,
  Catalog,
  Payments,
  Preferences,
];
const key = "bambinas-admin-demo-v1";
const slug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export default function Dashboard() {
  const [db, set] = useState(demo),
    [ready, init] = useState(false),
    [notice, notify] = useState("");
  const [screen, show] = useState<Screen>("Resumen"),
    [day, setDay] = useState(today),
    [menu, toggle] = useState(false);
  const [id, select] = useState(-1),
    [filter, tab] = useState(""),
    [modal, open] = useState<Modal | null>(null),
    [draft, setDraft] = useState<Flavor>(),
    [query, search] = useState("");
  useEffect(() => {
    function route() {
      show(
        screens.find((s) => slug(s) === location.hash.slice(1)) ?? "Resumen",
      );
      select(-1);
      tab("");
      open(null);
      toggle(false);
    }
    function start() {
      try {
        const data = localStorage.getItem(key);
        if (data) set(JSON.parse(data));
      } catch {
        notify("No se pudo leer la demo local.");
      }
      route();
      init(true);
    }
    start();
    window.addEventListener("popstate", route);
    return () => window.removeEventListener("popstate", route);
  }, []);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => notify(""), 3000);
    return () => clearTimeout(t);
  }, [notice]);
  function save(changes: Partial<Data>, message = "Cambios guardados") {
    const data = { ...db, ...changes };
    set(data);
    open(null);
    notify(message);
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      notify("Cambios solo en memoria. Al recargar se perderán.");
    }
  }
  function go(s: Screen, n = -1, t = "") {
    if (screen !== s) history.pushState(null, "", "#" + slug(s));
    show(s);
    select(n);
    tab(t);
    open(null);
    toggle(false);
    search("");
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  useEffect(() => {
    if (id < 0 || modal) return;
    const row = document.querySelector<HTMLElement>(
      ".bo .scroll [aria-pressed=true]",
    );
    if (row && row.parentElement) {
      const list = row.parentElement;
      const offset =
        row.getBoundingClientRect().top - list.getBoundingClientRect().top;
      if (offset < 0 || offset + row.offsetHeight > list.clientHeight)
        list.scrollTop += offset;
    }
    if (window.matchMedia("(max-width:800px)").matches) {
      document
        .querySelector(".bo .detail, .bo .selected")
        ?.scrollIntoView({ block: "start" });
    }
  }, [id, screen, modal]);
  function edit(f?: Flavor) {
    setDraft(f);
    open("flavor");
  }
  const index = screens.indexOf(screen),
    View = views[index];
  const orders = db.orders.filter((o) => o.date === day),
    pending = orders.filter((o) => o.pay === "Por revisar"),
    plan = production(db, day);
  const person = (n: number) => db.customers.find((c) => c.id === n)!;
  const client = person(id) ?? db.customers[0];
  const order = db.orders.find((o) => o.id === id) ?? orders[0];
  function update(o: Order, message?: string) {
    save({ orders: db.orders.map((a) => (a.id === o.id ? o : a)) }, message);
  }
  const print = ["Producción", "Entregas"].includes(screen);
  return (
    <Context.Provider
      value={{
        db,
        save,
        day,
        setDay,
        go,
        open,
        modal,
        id,
        select,
        filter,
        tab,
        order,
        client,
        person,
        update,
        plan,
        orders,
        pending,
        edit,
        draft,
        query,
        search,
      }}
    >
      <div
        className="bo"
        onKeyDown={(e) => {
          if (e.key === "Escape") toggle(false);
        }}
      >
        {menu && (
          <button
            aria-label="Cerrar navegación"
            className="shade"
            onClick={() => toggle(false)}
          />
        )}
        <aside className={menu ? "shown" : ""}>
          <div className="line">
            <Logo inverse className="brand" />
            <button
              className="mobile icon"
              onClick={() => toggle(false)}
              aria-label="Cerrar menú"
            >
              <X />
            </button>
          </div>
          <nav aria-label="Administración">
            {screens.map((s, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={s}
                  aria-current={s === screen ? "page" : undefined}
                  onClick={() => go(s)}
                >
                  <Icon />
                  {s}
                  {i === 1 && pending.length > 0 && <b>{pending.length}</b>}
                </button>
              );
            })}
          </nav>
          <div className="profile">
            <span className="avatar pink">F</span>Felipe · Administrador
          </div>
        </aside>
        <main>
          <div className="top">
            <button
              className="mobile icon"
              aria-label="Abrir menú"
              onClick={() => toggle(true)}
            >
              <Menu />
            </button>
            <div className="crumb">
              <button onClick={() => go("Resumen")}>Inicio</button> /{" "}
              <strong>{screen}</strong>
            </div>
            <span className="demo">Demo local</span>
            <button
              className="finder"
              aria-label="Buscar"
              onClick={() => {
                search("");
                open("search");
              }}
            >
              <Search />
              <span>Buscar pedido, cliente o producto...</span>
            </button>
            <button
              className="bell icon"
              aria-label="Notificaciones"
              onClick={() => open("notifications")}
            >
              <Bell />
              {pending.length > 0 && <i />}
            </button>
          </div>
          <div className="heading">
            <div>
              <h1>{screen}</h1>
              {index === 0 && <p>Buenos días, Felipe</p>}
              {index === 2 && <p>Solo pedidos confirmados</p>}
            </div>
            <div className="actions">
              {(index < 4 || index === 6) && (
                <label className="date">
                  <CalendarDays />
                  {day === today ? "Hoy, " : ""}
                  {dateLabel(day)}
                  <ChevronDown />
                  <input
                    type="date"
                    aria-label="Fecha de la demo"
                    value={day}
                    onClick={(e) => e.currentTarget.showPicker?.()}
                    onChange={(e) => {
                      if (e.target.value) {
                        setDay(e.target.value);
                        select(-1);
                      }
                    }}
                  />
                </label>
              )}
              {index <= 1 && (
                <button className="primary" onClick={() => open("order")}>
                  <Plus />
                  Nuevo pedido
                </button>
              )}
              {print && (
                <button className="primary" onClick={() => window.print()}>
                  <Printer />
                  Imprimir {index === 2 ? "lista" : "ruta"}
                </button>
              )}
              {index === 4 && (
                <button
                  className="primary"
                  onClick={() => {
                    select(-1);
                    open("customer");
                  }}
                >
                  <Plus />
                  Nuevo cliente
                </button>
              )}
              {index === 5 && (
                <button className="primary" onClick={() => edit()}>
                  <Plus />
                  Nuevo sabor
                </button>
              )}
              {index === 6 && (
                <button
                  className="primary"
                  disabled={!orders.length}
                  onClick={() => exportPayments(orders, person)}
                >
                  <Download />
                  Exportar
                </button>
              )}
            </div>
          </div>
          {ready && <View key={day} />}
        </main>
        {notice && (
          <div className="notice" role="status">
            {notice}
          </div>
        )}
        {modal && <Forms key={modal} />}
      </div>
    </Context.Provider>
  );
}
