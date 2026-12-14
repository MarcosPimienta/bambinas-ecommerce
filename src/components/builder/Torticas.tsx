"use client";

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { FLAVOR_BY_ID, boxLayout, type Flavor, type FlavorId } from "@/lib/catalog";
import { useBuilder, type Slot } from "@/store/builder";
import { CELL } from "./CardboardBox";

/* Shared geometry and materials, created once on the client. */
const GEO = {
  paper: new THREE.CylinderGeometry(0.67, 0.6, 0.2, 4, 1, true),
  paperBase: new THREE.PlaneGeometry(0.85, 0.85),
  cake: new RoundedBoxGeometry(0.76, 0.38, 0.76, 3, 0.05),
  glaze: new RoundedBoxGeometry(0.74, 0.05, 0.74, 2, 0.022),
  dot: new THREE.SphereGeometry(1, 10, 8),
  strip: new THREE.BoxGeometry(1, 0.018, 0.022),
  disc: new THREE.CylinderGeometry(0.1, 0.1, 0.03, 20),
  salt: new THREE.BoxGeometry(0.022, 0.022, 0.022),
};
const PAPER = new THREE.MeshStandardMaterial({
  color: "#FBF7EE",
  roughness: 0.6,
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.93,
});
const MATS = new Map<string, THREE.MeshStandardMaterial>();
const mat = (c: string) => {
  let m = MATS.get(c);
  if (!m) MATS.set(c, (m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 })));
  return m;
};

type Piece = { geo: THREE.BufferGeometry; color: string; pos: [number, number, number]; scale: [number, number, number]; ry: number };

function seeded(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Toppings for one tortica, laid out with a seeded random so each one stays the same. */
function toppings(f: Flavor, seed: number): { pieces: Piece[]; tilt: number } {
  const R = seeded(seed * 97 + 7);
  const y = f.glaze ? 0.455 : 0.42;
  const P = () => (R() - 0.5) * 0.6;
  const pieces: Piece[] = [];
  const add = (geo: THREE.BufferGeometry, color: string, x: number, z: number, scale: [number, number, number], ry = 0, yy = y) =>
    pieces.push({ geo, color, pos: [x, yy, z], scale, ry });

  if (f.topping === "dots")
    for (let k = 0; k < f.toppingCount; k++) {
      const r = (f.toppingSize ?? 0.03) * (0.7 + R() * 0.6);
      add(GEO.dot, f.toppingColors[k % f.toppingColors.length], P(), P(), [r, r * 0.7, r]);
    }
  if (f.topping === "drizzle") {
    for (let k = 0; k < f.toppingCount; k++) add(GEO.strip, f.toppingColors[0], 0, -0.28 + k * 0.14, [0.78, 1, 1.4], 0.6);
    if (f.salt) for (let k = 0; k < 10; k++) add(GEO.salt, "#FFFFFF", P(), P(), [1, 1, 1], R() * 3, y + 0.015);
  }
  if (f.topping === "banana") {
    const spots: [number, number][] = [[-0.17, -0.12], [0.17, -0.1], [0, 0.18]];
    spots.slice(0, f.toppingCount).forEach(([x, z]) => add(GEO.disc, f.toppingColors[0], x, z, [1.3, 1, 1.3], 0, y + 0.01));
    for (let k = 0; k < 6; k++) add(GEO.dot, f.toppingColors[1], P(), P(), [0.025, 0.015, 0.025]);
  }
  if (f.topping === "zest")
    for (let k = 0; k < f.toppingCount; k++) add(GEO.strip, f.toppingColors[k % 2], P(), P(), [0.14 + R() * 0.1, 1, 1], R() * 3);

  return { pieces, tilt: (R() - 0.5) * 0.08 };
}

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const bounce = (t: number) => {
  const n = 7.5625, d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
};

interface TorticaProps {
  flavor: FlavorId;
  seed: number;
  position: [number, number, number];
  delay: number;
  leaving: boolean;
  onGone: () => void;
  onPick?: () => void;
}

function Tortica({ flavor, seed, position, delay, leaving, onGone, onPick }: TorticaProps) {
  const f = FLAVOR_BY_ID[flavor];
  const { pieces, tilt } = useMemo(() => toppings(f, seed), [f, seed]);
  const group = useRef<THREE.Group>(null);
  const anim = useRef<{ start: number | null; leaveStart: number | null; leaveFrom: number }>({
    start: null,
    leaveStart: null,
    leaveFrom: 0,
  });
  const instant = useMemo(() => reduceMotion(), []);

  useFrame(({ clock }) => {
    const g = group.current;
    if (!g) return;
    const now = clock.elapsedTime;
    const a = anim.current;
    if (leaving) {
      if (instant) return onGone();
      if (a.leaveStart == null) {
        a.leaveStart = now;
        a.leaveFrom = g.position.y;
      }
      const u = Math.min(1, (now - a.leaveStart) / 0.35);
      g.position.y = a.leaveFrom + (2 - a.leaveFrom) * u * u;
      g.scale.setScalar(1 - u * 0.6);
      if (u >= 1) onGone();
      return;
    }
    if (a.start == null) a.start = now + delay / 1000;
    const t = (now - a.start) / 0.65;
    g.visible = t >= 0 || instant;
    g.position.y = instant ? 0 : 3.2 * (1 - bounce(Math.min(1, Math.max(0, t))));
  });

  const click = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6 || leaving || !onPick) return;
    e.stopPropagation();
    onPick();
  };

  return (
    <group ref={group} position={[position[0], 3.2, position[2]]} visible={false} onClick={click}>
      <mesh geometry={GEO.paper} material={PAPER} position={[0, 0.1, 0]} rotation-y={Math.PI / 4} receiveShadow />
      <mesh geometry={GEO.paperBase} material={PAPER} position={[0, 0.035, 0]} rotation-x={-Math.PI / 2} />
      <mesh geometry={GEO.cake} material={mat(f.sponge)} position={[0, 0.23, 0]} rotation-y={tilt} castShadow receiveShadow />
      {f.glaze && <mesh geometry={GEO.glaze} material={mat(f.glaze)} position={[0, 0.43, 0]} castShadow />}
      {pieces.map((p, i) => (
        <mesh key={i} geometry={p.geo} material={mat(p.color)} position={p.pos} scale={p.scale} rotation-y={p.ry} castShadow />
      ))}
    </group>
  );
}

interface Entry {
  key: string;
  slot: number;
  flavor: FlavorId;
  delay: number;
  leaving: boolean;
}

let uid = 0;

/** Turns the builder's slots into torticas, animating each one in and out. */
export function Torticas() {
  const size = useBuilder((s) => s.size);
  const slots = useBuilder((s) => s.slots);
  const removeAt = useBuilder((s) => s.removeAt);
  const [entries, setEntries] = useState<Entry[]>([]);
  const prev = useRef<{ size: number; slots: Slot[] }>({ size: 0, slots: [] });

  useEffect(() => {
    const before = prev.current;
    prev.current = { size, slots };
    setEntries((cur) => {
      if (before.size !== size) {
        // New box: drop everything again, staggered.
        return slots.flatMap((fl, i) => (fl ? [{ key: `t${uid++}`, slot: i, flavor: fl, delay: i * 70, leaving: false }] : []));
      }
      let next = cur;
      let batch = 0;
      slots.forEach((fl, i) => {
        if (before.slots[i] === fl) return;
        next = next.map((e) => (e.slot === i && !e.leaving ? { ...e, leaving: true } : e));
        if (fl) next = [...next, { key: `t${uid++}`, slot: i, flavor: fl, delay: batch++ * 90, leaving: false }];
      });
      return next;
    });
  }, [size, slots]);

  const { cols, rows } = boxLayout(size);
  const pos = (i: number): [number, number, number] => [
    ((i % cols) - (cols - 1) / 2) * CELL,
    0,
    (Math.floor(i / cols) - (rows - 1) / 2) * CELL,
  ];

  return (
    <group>
      {entries.map((e) => (
        <Tortica
          key={e.key}
          flavor={e.flavor}
          seed={e.slot + e.flavor.length * 13}
          position={pos(e.slot)}
          delay={e.delay}
          leaving={e.leaving}
          onGone={() => setEntries((cur) => cur.filter((x) => x.key !== e.key))}
          onPick={() => removeAt(e.slot)}
        />
      ))}
    </group>
  );
}
