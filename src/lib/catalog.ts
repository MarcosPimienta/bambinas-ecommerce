import { asset } from "./asset";
export type FlavorId =
  | "pistacho"
  | "avellana"
  | "caramelo"
  | "platano"
  | "choclo"
  | "limon"
  | "naranja"
  | "red-velvet"
  | "vainilla";

export interface Flavor {
  id: FlavorId;
  code: string;
  name: string;
  /** Brand chip colour from the identity manual. */
  chip: string;
  description: string;
  image: string;
}

export const FLAVORS: Flavor[] = [
  {
    id: "pistacho",
    code: "01",
    name: "Pistacho",
    chip: "#A0C08F",
    description: "Crema de pistacho y pistachos troceados sobre una miga suave.",
    image: asset("/img/cakes/pistacho.webp"),
  },
  {
    id: "avellana",
    code: "02",
    name: "Avellana",
    chip: "#6B492E",
    description: "Crema de avellanas y cacao puro con avellanas troceadas.",
    image: asset("/img/cakes/avellana.webp"),
  },
  {
    id: "caramelo",
    code: "03",
    name: "Caramelo Salado",
    chip: "#CF8934",
    description: "Caramelo cremoso con un toque de sal.",
    image: asset("/img/cakes/caramelo.webp"),
  },
  {
    id: "platano",
    code: "04",
    name: "Plátano Maduro",
    chip: "#E3B23C",
    description: "Miga húmeda con rodajas de plátano maduro doradas al horno.",
    image: asset("/img/cakes/platano.webp"),
  },
  {
    id: "choclo",
    code: "05",
    name: "Choclo",
    chip: "#EED076",
    description: "Maíz blanco tierno y una suave crema de quesito.",
    image: asset("/img/cakes/choclo.webp"),
  },
  {
    id: "limon",
    code: "06",
    name: "Limón",
    chip: "#A6CA46",
    description: "Glaseado de limón con ralladura fresca.",
    image: asset("/img/cakes/limon.webp"),
  },
  {
    id: "naranja",
    code: "07",
    name: "Naranja",
    chip: "#C68042",
    description: "Glaseado suave con ralladura de naranja.",
    image: asset("/img/cakes/naranja.webp"),
  },
  {
    id: "red-velvet",
    code: "08",
    name: "Red Velvet",
    chip: "#992F3D",
    description: "Bizcocho rojo con notas de cacao, crema de queso y migas de Red Velvet.",
    image: asset("/img/cakes/red-velvet.webp"),
  },
  {
    id: "vainilla",
    code: "09",
    name: "Vainilla",
    chip: "#F2D5A0",
    description: "Miga esponjosa, aroma suave de vainilla y una corteza dorada.",
    image: asset("/img/cakes/vainilla.webp"),
  },
];

export const FLAVOR_BY_ID = Object.fromEntries(
  FLAVORS.map((f) => [f.id, f]),
) as Record<FlavorId, Flavor>;

export type BoxSize = 4 | 6 | 8;
export type StickerColor = "rosa" | "miel" | "mandarina" | "verde";

/** Grid layout (columns × rows) for each box size, from the production dielines. */
export const BOX_SIZES: { size: BoxSize; cols: number; rows: number; price: number | null }[] = [
  { size: 4, cols: 2, rows: 2, price: null },
  { size: 6, cols: 3, rows: 2, price: null },
  { size: 8, cols: 4, rows: 2, price: null },
];

export const STICKERS: { id: StickerColor; name: string; hex: string }[] = [
  { id: "rosa", name: "Rosa Alegría", hex: "#EE809A" },
  { id: "miel", name: "Amarillo Miel", hex: "#F9B712" },
  { id: "mandarina", name: "Mandarina", hex: "#FC7632" },
  { id: "verde", name: "Verde Bosque", hex: "#2F4F32" },
];

export const boxLayout = (size: BoxSize) => BOX_SIZES.find((b) => b.size === size)!;
export const stickerColor = (id: StickerColor) => STICKERS.find((c) => c.id === id)!;

/** Prices are not defined yet; null renders as "Por definir". */
export function formatPrice(value: number | null): string {
  if (value == null) return "Por definir";
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(value);
}
