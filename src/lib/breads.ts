import { asset } from "./asset";

export const breads = {
  brioche: {
    name: "Brioche",
    description: "Corteza dorada y brillante, con una miga suave. Ideal para tostadas francesas.",
  },
  "masa-madre": {
    name: "Masa madre",
    description: "Hogaza redonda de corteza rústica y un toque ácido. Pruébalo tostado con aceite de oliva.",
  },
  "brioche-chocolate": {
    name: "Brioche de chocolate",
    description: "Miga suave de cacao, corteza brillante y trocitos de chocolate por encima.",
  },
  keto: {
    name: "Pan Keto",
    description: "Pan de molde con miga compacta y una cubierta dorada y crujiente.",
  },
};

export type BreadId = keyof typeof breads;
export const breadIds = Object.keys(breads) as BreadId[];

export function breadAsset(id: BreadId, format: "webp" | "glb") {
  const name = id === "masa-madre" ? "hogaza" : id;
  return asset(`/img/3D-models/web/${name}${format === "glb" ? "-slices" : ""}.${format}`);
}

export function breadLineId(id: BreadId, sliced: boolean) {
  return `bread-${id}${sliced ? "-sliced" : ""}`;
}
