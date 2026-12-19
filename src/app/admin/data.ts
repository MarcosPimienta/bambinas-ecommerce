import { FLAVORS, STICKERS, formatPrice } from "@/lib/catalog";

export const screens = [
  "Resumen",
  "Pedidos",
  "Producción",
  "Entregas",
  "Clientes",
  "Catálogo",
  "Pagos",
  "Configuración",
] as const;
export type Screen = (typeof screens)[number];
export type Customer = {
  id: number;
  name: string;
  phone: string;
  address: string;
};
export type Order = {
  id: number;
  client: number;
  date: string;
  time: string;
  items: string[];
  seal: string;
  price: number;
  bold: boolean;
  pay: "Por revisar" | "Confirmado" | "Pendiente";
  pickup: boolean;
  address: string;
  note: string;
  driver: string;
  stage: "En cocina" | "Lista" | "En camino" | "Entregada";
  messages: string[];
};
export const today = "2025-01-24";
export const price = (v: number) => formatPrice(v);
export const total = (orders: Order[]) =>
  orders.reduce((sum, o) => sum + o.price, 0);
export const dateLabel = (d: string) =>
  new Date(d + "T12:00:00").toLocaleDateString("es-CO", {
    day: "numeric",
    month: "short",
  });
export function shift(d: string, n: number) {
  const t = new Date(d + "T12:00:00Z");
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}
export const matches = (s: string, q: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .includes(
      q
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, ""),
    );
export const count = (a: string[], k: string) =>
  a.filter((x) => x === k).length;
export function demo() {
  const customers = [
    "Ana Pérez",
    "Camila López",
    "Daniel Ruiz",
    "Juan Ríos",
    "Laura Gómez",
    "Mateo Ruiz",
    "Sofía Gil",
    "Luis Cano",
    "Elena Castro",
    "María Gil",
    "Isabel Soto",
    "Pablo León",
  ].map((name, id) => ({
    id,
    name,
    phone: "+57 30" + (id % 10) + " 000 00" + String(id).padStart(2, "0"),
    address: [
      "Cra. 43A #10-25 · El Poblado",
      "Calle 34 #78-12 · Laureles",
      "Cra. 48 #18-40 · Ciudad del Río",
    ][id % 3],
  }));
  const flavors = FLAVORS.map((f) => ({
    id: String(f.id),
    name: f.name,
    description: f.description,
    image: f.image,
    active: true,
  }));
  const seals = STICKERS.map((s) => ({ ...s, active: true }));
  const sizes = [4, 6, 8].map((size) => ({
    size,
    price: size * 12000,
    active: true,
  }));
  const ready = [12, 6, 8, 2, 4, 4, 2, 10, 0];
  const pool = (nums: number[]) =>
    nums.flatMap((n, i) => Array<string>(n).fill(flavors[i].id));
  const baked = pool(ready),
    todo = pool([0, 2, 2, 4, 4, 4, 4, 0, 4]);
  const progress: Record<string, Record<string, number>> = {
    [today]: Object.fromEntries(flavors.map((f, i) => [f.id, ready[i]])),
  };
  const orders: Order[] = [];
  function add(
    id: number,
    client: number,
    date: string,
    time: string,
    items: string[],
    stage: Order["stage"],
    paid = true,
    bold = false,
    pickup = false,
  ) {
    orders.push({
      id,
      client,
      date,
      time,
      items,
      seal: seals[id % 4].id,
      price: items.length * 12000,
      bold,
      pay: paid ? "Confirmado" : "Por revisar",
      pickup,
      address: customers[client].address,
      note: pickup ? "" : "Dejar en portería",
      driver: pickup ? "" : "Carlos Mejía",
      stage,
      messages: [],
    });
  }
  const sample = (size: number, i: number) =>
    Array.from({ length: size }, (_, k) => flavors[(i + k) % 9].id);
  const take = (a: string[], size: number) =>
    Array.from({ length: size }, (_, k) => a.splice((k * 7) % a.length, 1)[0]);
  [8, 6, 4, 6, 6, 4, 8, 6, 6, 8, 4, 6].forEach((size, i) =>
    add(
      [1046, 1045, 1039, 1038, 1037, 1036, 1035, 1034, 1043, 1042, 1040, 1033][
        i
      ],
      [0, 1, 8, 9, 10, 11, 6, 7, 2, 6, 7, 11][i],
      today,
      [
        "11:30",
        "13:00",
        "08:00",
        "08:15",
        "08:45",
        "09:00",
        "09:15",
        "10:15",
        "14:30",
        "15:00",
        "16:30",
        "17:00",
      ][i],
      take(i < 8 ? baked : todo, size),
      i < 2
        ? "Lista"
        : i < 7
          ? "Entregada"
          : i === 7
            ? "En camino"
            : "En cocina",
      true,
      [0, 3, 5, 7].includes(i),
      [1, 4, 6, 10].includes(i),
    ),
  );
  [1048, 1047, 1044, 1041, 1032, 1031].forEach((id, i) =>
    add(
      id,
      [4, 5, 3, 8, 9, 10][i],
      today,
      "16:" + String(i * 5).padStart(2, "0"),
      i ? sample(i % 2 ? 4 : 6, i) : pool([2, 0, 0, 0, 0, 2, 0, 2, 0]),
      "En cocina",
      false,
      false,
      i === 0,
    ),
  );
  let id = 1030;
  [9, 7, 8, 7, 4, 5].forEach((n, d) => {
    for (let j = 0; j < n; j++)
      add(
        id--,
        (j + d) % 12,
        shift(today, -d - 1),
        "10:30",
        sample(6, j),
        "Entregada",
        true,
        j % 3 === 0,
      );
  });
  return {
    customers,
    flavors,
    seals,
    sizes,
    orders: orders.sort((a, b) => b.id - a.id),
    progress,
    settings: {
      name: "Bambinas",
      city: "Medellín",
      phone: "+57 300 000 0000",
      open: "08:00",
      close: "18:00",
      capacity: 120,
      zone: "Medellín",
      drivers: "Carlos Mejía, Sara Gil",
      wa: true,
      bold: true,
    },
    team: [{ name: "Felipe", role: "Administrador" }],
  };
}
export type Data = ReturnType<typeof demo>;
export type Flavor = Data["flavors"][number];
export function production(db: Data, date: string) {
  const paid = db.orders
    .filter((o) => o.date === date && o.pay === "Confirmado")
    .sort((a, b) => a.time.localeCompare(b.time));
  const items = paid.flatMap((o) => o.items);
  const allocated = paid
    .filter((o) => o.stage !== "En cocina")
    .flatMap((o) => o.items);
  const rows = db.flavors.map((f) => {
    const needed = count(items, f.id),
      min = count(allocated, f.id);
    const done = Math.min(
      needed,
      Math.max(min, db.progress[date]?.[f.id] ?? 0),
    );
    return { ...f, needed, done, min, left: needed - done };
  });
  return {
    paid,
    rows,
    needed: items.length,
    done: rows.reduce((s, r) => s + r.done, 0),
  };
}
