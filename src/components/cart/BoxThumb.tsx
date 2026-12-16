import { FLAVOR_BY_ID, boxColor, boxLayout, type BoxColor, type BoxSize, type FlavorId } from "@/lib/catalog";

/** Flat top view of a box: one coloured square per tortica. */
export function BoxThumb({ size, color, flavors }: { size: BoxSize; color: BoxColor; flavors: FlavorId[] }) {
  const { cols } = boxLayout(size);
  return (
    <div
      className="cart-item__box"
      aria-hidden="true"
      style={{ background: boxColor(color).hex, gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {flavors.map((f, i) => (
        <i key={i} style={{ background: FLAVOR_BY_ID[f].chip }} />
      ))}
    </div>
  );
}

export function describeFlavors(flavors: FlavorId[]): string {
  const counts = new Map<FlavorId, number>();
  flavors.forEach((f) => counts.set(f, (counts.get(f) ?? 0) + 1));
  return [...counts].map(([f, n]) => `${n} ${FLAVOR_BY_ID[f].name}`).join(" · ");
}
