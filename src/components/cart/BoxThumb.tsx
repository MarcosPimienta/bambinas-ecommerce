import Image from "next/image";
import { asset } from "@/lib/asset";
import { FLAVOR_BY_ID, boxLayout, type StickerColor, type BoxSize, type FlavorId } from "@/lib/catalog";

/** Flat top view of a box: one rendered thumbnail per tortica. */
export function BoxThumb({ size, color, flavors }: { size: BoxSize; color: StickerColor; flavors: FlavorId[] }) {
  const { cols } = boxLayout(size);
  return (
    <div
      className="cart-item__box"
      aria-hidden="true"
      style={{ background: "#d4a574", gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {flavors.map((f, i) => (
        <Image key={i} src={FLAVOR_BY_ID[f].image} alt="" width={32} height={30} />
      ))}
      <Image className="cart-item__seal" src={asset(`/img/sello-${color}.webp`)} alt="" width={24} height={24} />
    </div>
  );
}

export function describeFlavors(flavors: FlavorId[]): string {
  const counts = new Map<FlavorId, number>();
  flavors.forEach((f) => counts.set(f, (counts.get(f) ?? 0) + 1));
  return [...counts].map(([f, n]) => `${n} ${FLAVOR_BY_ID[f].name}`).join(" · ");
}
