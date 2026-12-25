import Image from "next/image";
import type { CartItem } from "@/store/cart";
import { breadAsset, breads } from "@/lib/breads";
import { BoxThumb, describeFlavors } from "./BoxThumb";

export function itemTitle(item: CartItem) {
  return "bread" in item ? breads[item.bread].name
    : `Caja kraft x${item.size}`;
}

export function itemDetail(item: CartItem) {
  return "bread" in item ? (item.sliced ? "Pan rebanado" : "Pan entero") : describeFlavors(item.flavors);
}

export function ItemThumb({ item }: { item: CartItem }) {
  return "bread" in item
    ? <Image src={breadAsset(item.bread, "webp")} alt="" width={92} height={72} />
    : <BoxThumb size={item.size} color={item.color} flavors={item.flavors} />;
}
