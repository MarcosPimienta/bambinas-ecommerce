"use client";

import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import type * as THREE from "three";
import { boxLayout, type FlavorId } from "@/lib/catalog";
import { useBuilder, type Slot } from "@/store/builder";
import { MODEL_SCALE, useModel } from "./models";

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
  position: [number, number, number];
  delay: number;
  leaving: boolean;
  onGone: () => void;
  onPick?: () => void;
}

function Tortica({ flavor, position, delay, leaving, onGone, onPick }: TorticaProps) {
  const cake = useModel(flavor);
  const paper = useModel("papel");
  const closed = useBuilder((s) => s.closed);
  const group = useRef<THREE.Group>(null);
  const anim = useRef<{ start: number | null; leaveStart: number | null; leaveFrom: number }>({
    start: null,
    leaveStart: null,
    leaveFrom: 0,
  });
  const instant = useMemo(() => reduceMotion(), []);

  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(), [leaving, invalidate]);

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
      else invalidate();
      return;
    }
    if (a.start == null) a.start = now + delay / 1000;
    const t = (now - a.start) / 0.65;
    if (!instant && t < 1) invalidate();
    g.visible = t >= 0 || instant;
    g.position.y = instant ? 0 : 3.2 * (1 - bounce(Math.min(1, Math.max(0, t))));
  });

  const click = (e: ThreeEvent<MouseEvent>) => {
    if (closed || e.delta > 6 || leaving || !onPick) return;
    e.stopPropagation();
    onPick();
  };

  return (
    <group ref={group} position={[position[0], 3.2, position[2]]} visible={false}>
      <primitive object={cake} scale={MODEL_SCALE} dispose={null} />
      {/* Compress the bowed edges slightly to clear the adjoining 54 mm cells. */}
      <group scale={[0.96, 1, 0.96]}>
        <primitive object={paper} scale={MODEL_SCALE} dispose={null} />
      </group>
      <mesh position-y={0.31} onClick={click}>
        <boxGeometry args={[0.97, 0.62, 0.97]} />
        <meshBasicMaterial visible={false} />
      </mesh>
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

/** Turns the builder's slots into torticas, animating each one in and out. */
export function Torticas({ editable = true }: { editable?: boolean }) {
  const size = useBuilder((s) => s.size);
  const slots = useBuilder((s) => s.slots);
  const removeAt = useBuilder((s) => s.removeAt);
  const [entries, setEntries] = useState<Entry[]>([]);
  const revision = useRef(0);
  const prev = useRef<{ size: number; slots: Slot[] }>({ size: 0, slots: [] });

  useEffect(() => {
    // Keep keys across Fast Refresh and distinguish replacements still animating out.
    // Capture once so React can replay the state updater without changing keys.
    const generation = ++revision.current;
    const before = prev.current;
    prev.current = { size, slots };
    setEntries((cur) => {
      if (before.size !== size) {
        // New box: drop everything again, staggered.
        return slots.flatMap((fl, i) => (fl ? [{ key: `${generation}:${i}`, slot: i, flavor: fl, delay: i * 70, leaving: false }] : []));
      }
      let next = cur;
      let batch = 0;
      slots.forEach((fl, i) => {
        if (before.slots[i] === fl) return;
        next = next.map((e) => (e.slot === i && !e.leaving ? { ...e, leaving: true } : e));
        if (fl) next = [...next, { key: `${generation}:${i}`, slot: i, flavor: fl, delay: batch++ * 90, leaving: false }];
      });
      return next;
    });
  }, [size, slots]);

  const { cols, rows } = boxLayout(size);
  const pos = (i: number): [number, number, number] => [
    (i % cols) - (cols - 1) / 2,
    0,
    Math.floor(i / cols) - (rows - 1) / 2,
  ];

  return (
    <group>
      {entries.map((e) => (
        <Suspense key={e.key} fallback={null}>
          <Tortica
            flavor={e.flavor}
            position={pos(e.slot)}
            delay={e.delay}
            leaving={e.leaving}
            onGone={() => setEntries((cur) => cur.filter((x) => x.key !== e.key))}
            onPick={editable ? () => removeAt(e.slot) : undefined}
          />
        </Suspense>
      ))}
    </group>
  );
}
