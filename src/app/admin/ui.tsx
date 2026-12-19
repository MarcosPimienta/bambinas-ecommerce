import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { X, type LucideIcon } from "lucide-react";
import {
  type Customer,
  type Order,
  type Data,
  type Flavor,
  type Screen,
  production,
} from "./data";
export type Modal =
  | "order"
  | "customer"
  | "review"
  | "progress"
  | "receipt"
  | "chat"
  | "flavor"
  | "reset"
  | "team"
  | "notifications"
  | "search";
export type State = {
  db: Data;
  save: (d: Partial<Data>, message?: string) => void;
  day: string;
  setDay: (d: string) => void;
  go: (s: Screen, id?: number, filter?: string) => void;
  open: (m: Modal | null) => void;
  modal: Modal | null;
  id: number;
  select: (id: number) => void;
  filter: string;
  tab: (t: string) => void;
  order: Order;
  client: Customer;
  person: (id: number) => Customer;
  update: (o: Order, message?: string) => void;
  plan: ReturnType<typeof production>;
  orders: Order[];
  pending: Order[];
  edit: (f?: Flavor) => void;
  draft?: Flavor;
  query: string;
  search: (q: string) => void;
};
export const Context = createContext<State | null>(null);
export const useAdmin = () => useContext(Context)!;
export function Avatar({ name }: { name: string }) {
  return (
    <span
      className="avatar"
      style={{
        background: ["#e1ebd6", "#fbe2df", "#ffedc9", "#dee9f6"][
          name.charCodeAt(0) % 4
        ],
      }}
    >
      {name
        .split(" ")
        .slice(0, 2)
        .map((x) => x[0])
        .join("")
        .toUpperCase()}
    </span>
  );
}
export function Badge({ children }: { children: string }) {
  return (
    <span
      className={
        "badge " +
        (["Por revisar", "En cocina", "En camino"].includes(children)
          ? "amber"
          : children === "Pendiente"
            ? "pink"
            : "")
      }
    >
      {children}
    </span>
  );
}
export function Tabs({ names }: { names: string[] }) {
  const { filter, tab } = useAdmin();
  return (
    <div className="tabs">
      {names.map((n, i) => (
        <button
          key={n}
          aria-pressed={filter === n || (!filter && !i)}
          onClick={() => tab(n)}
        >
          {n}
        </button>
      ))}
    </div>
  );
}
export function Metric({
  icon: Icon,
  label,
  value,
  tone = "",
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  tone?: string;
}) {
  return (
    <div className="card metric">
      <span className={"tile " + tone}>
        <Icon />
      </span>
      <div>
        {label}
        <strong>{value}</strong>
      </div>
    </div>
  );
}
export function Empty() {
  return <p className="empty">No hay resultados para esta selección.</p>;
}
export function Dialog({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { open } = useAdmin();
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={() => open(null)}
      onClick={(e) => {
        if (e.target === ref.current) open(null);
      }}
    >
      <div className="sheet">
        <div className="line">
          <h2>{title}</h2>
          <button
            aria-label="Cerrar"
            className="icon"
            onClick={() => open(null)}
          >
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Toggle({
  label,
  on,
  change,
}: {
  label: string;
  on: boolean;
  change: () => void;
}) {
  return (
    <button
      type="button"
      className="switch"
      role="switch"
      aria-label={label}
      aria-checked={on}
      onClick={change}
    />
  );
}
export function itemList(db: Data, o: Order) {
  return db.flavors
    .map((f) => ({ name: f.name, n: o.items.filter((i) => i === f.id).length }))
    .filter((f) => f.n)
    .map((f) => f.n + " " + f.name)
    .join(", ");
}
export function seal(db: Data, o: Order) {
  return db.seals.find((s) => s.id === o.seal)!;
}
