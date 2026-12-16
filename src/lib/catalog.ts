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
    description: "Notas herbales, textura crujiente, perfil elegante.",
    image: asset("/img/sabor-01-pistacho.jpg"),
  },
  {
    id: "avellana",
    code: "02",
    name: "Avellana",
    chip: "#6B492E",
    description: "Perfil profundo y tostado, notas dominantes de cacao.",
    image: asset("/img/sabor-02-avellana.jpg"),
  },
  {
    id: "caramelo",
    code: "03",
    name: "Caramelo Salado",
    chip: "#CF8934",
    description: "Dulzor complejo, contraste salino brillante.",
    image: asset("/img/sabor-03-caramelo.jpg"),
  },
  {
    id: "platano",
    code: "04",
    name: "Plátano Maduro",
    chip: "#E3B23C",
    description: "Dulzor tropical profundo, textura densa y húmeda.",
    image: asset("/img/sabor-04-platano.jpg"),
  },
  {
    id: "choclo",
    code: "05",
    name: "Choclo",
    chip: "#EED076",
    description: "Perfil rústico, textura granulada, tradición de hogar.",
    image: asset("/img/sabor-05-choclo.jpg"),
  },
  {
    id: "limon",
    code: "06",
    name: "Limón",
    chip: "#A6CA46",
    description: "Acidez brillante, frescura, coronado con glaseado.",
    image: asset("/img/sabor-06-limon.jpg"),
  },
  {
    id: "naranja",
    code: "07",
    name: "Naranja",
    chip: "#C68042",
    description: "Cítrico dulce suave, perfil aromático por ralladura.",
    image: asset("/img/sabor-07-naranja.jpg"),
  },
  {
    id: "red-velvet",
    code: "08",
    name: "Red Velvet",
    chip: "#992F3D",
    description: "Bizcocho rojo con notas de cacao, crema de queso y migas de Red Velvet.",
    image: asset("/img/sabor-08-red-velvet.jpg"),
  },
  {
    id: "vainilla",
    code: "09",
    name: "Vainilla",
    chip: "#F2D5A0",
    description: "Miga esponjosa, aroma suave de vainilla y una corteza dorada.",
    image: asset("/img/sabor-09-vainilla.jpg"),
  },
];

export const FLAVOR_BY_ID = Object.fromEntries(
  FLAVORS.map((f) => [f.id, f]),
) as Record<FlavorId, Flavor>;

export type BoxSize = 4 | 6 | 8;
export type BoxColor = "kraft" | "verde";

/** Grid layout (columns × rows) for each box size, from the production dielines. */
export const BOX_SIZES: { size: BoxSize; cols: number; rows: number; price: number | null }[] = [
  { size: 4, cols: 2, rows: 2, price: null },
  { size: 6, cols: 3, rows: 2, price: null },
  { size: 8, cols: 4, rows: 2, price: null },
];

export const BOX_COLORS: { id: BoxColor; name: string; hex: string }[] = [
  { id: "kraft", name: "Kraft", hex: "#C8A67B" },
  { id: "verde", name: "Verde oliva salvia", hex: "#A09771" },
];

export const boxLayout = (size: BoxSize) => BOX_SIZES.find((b) => b.size === size)!;
export const boxColor = (id: BoxColor) => BOX_COLORS.find((c) => c.id === id)!;

/** Prices are not defined yet; null renders as "Por definir". */
export function formatPrice(value: number | null): string {
  if (value == null) return "Por definir";
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(value);
}
