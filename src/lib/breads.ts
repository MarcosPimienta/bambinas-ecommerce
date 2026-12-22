import { asset } from "./asset";

export const breads = {
  brioche: {
    name: "Brioche",
    description: "Corteza dorada y brillante, con una miga suave. Ideal para tostadas francesas.",
  },
  "masa-madre": {
    name: "Masa madre",
    description: "Corteza rústica y un toque ácido. Pruébalo tostado con aceite de oliva.",
  },
};

export type BreadId = keyof typeof breads;
export function breadAsset(id: BreadId, format: "webp" | "glb") {
  return asset(`/img/3D-models/web/${id}.${format}`);
}
