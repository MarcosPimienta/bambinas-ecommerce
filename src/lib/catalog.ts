export type FlavorId =
  | "pistacho"
  | "avellana"
  | "caramelo"
  | "platano"
  | "choclo"
  | "limon"
  | "naranja";

export type ToppingStyle = "dots" | "drizzle" | "banana" | "zest";

export interface Flavor {
  id: FlavorId;
  code: string;
  name: string;
  /** Brand chip colour from the identity manual. */
  chip: string;
  description: string;
  image: string;
  /** 3D look of the tortica. */
  sponge: string;
  glaze?: string;
  topping: ToppingStyle;
  toppingColors: string[];
  toppingCount: number;
  toppingSize?: number;
  salt?: boolean;
}

export const FLAVORS: Flavor[] = [
  {
    id: "pistacho",
    code: "01",
    name: "Pistacho",
    chip: "#A0C08F",
    description: "Notas herbales, textura crujiente, perfil elegante.",
    image: "/img/sabor-01-pistacho.jpg",
    sponge: "#C9B46A",
    glaze: "#A9C27A",
    topping: "dots",
    toppingColors: ["#7E9A45", "#5F7A33"],
    toppingCount: 22,
    toppingSize: 0.035,
  },
  {
    id: "avellana",
    code: "02",
    name: "Avellana",
    chip: "#6B492E",
    description: "Perfil profundo y tostado, notas dominantes de cacao.",
    image: "/img/sabor-02-avellana.jpg",
    sponge: "#5A3A27",
    glaze: "#3E2618",
    topping: "dots",
    toppingColors: ["#C99B6B", "#A87A4E"],
    toppingCount: 7,
    toppingSize: 0.06,
  },
  {
    id: "caramelo",
    code: "03",
    name: "Caramelo Salado",
    chip: "#CF8934",
    description: "Dulzor complejo, contraste salino brillante.",
    image: "/img/sabor-03-caramelo.jpg",
    sponge: "#E0B26E",
    glaze: "#C47A2C",
    topping: "drizzle",
    toppingColors: ["#8A5424"],
    toppingCount: 5,
    salt: true,
  },
  {
    id: "platano",
    code: "04",
    name: "Plátano Maduro",
    chip: "#E3B23C",
    description: "Dulzor tropical profundo, textura densa y húmeda.",
    image: "/img/sabor-04-platano.jpg",
    sponge: "#D7AA5A",
    topping: "banana",
    toppingColors: ["#F2E0A0", "#9C5F26"],
    toppingCount: 3,
  },
  {
    id: "choclo",
    code: "05",
    name: "Choclo",
    chip: "#EED076",
    description: "Perfil rústico, textura granulada, tradición de hogar.",
    image: "/img/sabor-05-choclo.jpg",
    sponge: "#E5C362",
    topping: "dots",
    toppingColors: ["#F3D97F", "#C9A040"],
    toppingCount: 46,
    toppingSize: 0.028,
  },
  {
    id: "limon",
    code: "06",
    name: "Limón",
    chip: "#A6CA46",
    description: "Acidez brillante, frescura, coronado con glaseado.",
    image: "/img/sabor-06-limon.jpg",
    sponge: "#EBDDA6",
    glaze: "#F8F3DC",
    topping: "zest",
    toppingColors: ["#B9CF4A", "#E3D16A"],
    toppingCount: 9,
  },
  {
    id: "naranja",
    code: "07",
    name: "Naranja",
    chip: "#C68042",
    description: "Cítrico dulce suave, perfil aromático por ralladura.",
    image: "/img/sabor-07-naranja.jpg",
    sponge: "#E3A14F",
    topping: "zest",
    toppingColors: ["#D2641C", "#B8551A"],
    toppingCount: 12,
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
