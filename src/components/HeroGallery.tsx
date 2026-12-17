"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { asset } from "@/lib/asset";

const photos = [
  { label: "Compartir", file: "compartir-kraft", alt: "Dos personas comparten torticas de pistacho y Red Velvet con café." },
  { label: "Regalar", file: "regalo-redondo", alt: "Caja kraft Bambinas con sticker redondo rosa y dos torticas en papel estampado." },
];

export function HeroGallery() {
  const [selected, setSelected] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);

  return (
    <div className="hero__photo" role="group" aria-label="Fotos de Bambinas"
      onTouchStart={({ touches }) => {
        start.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
      }}
      onTouchEnd={({ changedTouches }) => {
        if (!start.current) return;
        const dx = changedTouches[0].clientX - start.current.x;
        const dy = changedTouches[0].clientY - start.current.y;
        if (Math.abs(dx) > Math.max(45, Math.abs(dy))) setSelected(dx < 0 ? 1 : 0);
        start.current = null;
      }}
    >
      {photos.map(({ file, alt }, index) => (
        <Image key={file} src={asset(`/img/${file}.webp`)} fill
          priority={index === 0} sizes="(max-width: 760px) 100vw, 53vw"
          alt={alt} aria-hidden={selected !== index} />
      ))}
      <div className="hero__switch">
        {photos.map(({ label }, index) => (
          <button type="button" key={label} aria-pressed={selected === index} onClick={() => setSelected(index)}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
