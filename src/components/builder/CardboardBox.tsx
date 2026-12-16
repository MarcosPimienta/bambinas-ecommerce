"use client";

import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useBuilder } from "@/store/builder";
import { MODEL_SCALE, useModel } from "./models";

export function CardboardBox() {
  const size = useBuilder((s) => s.size);
  const color = useBuilder((s) => s.color);
  const closed = useBuilder((s) => s.closed);
  const model = useModel(`caja-${size}-${color}`);
  const progress = useRef(Number(closed));
  const instant = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);

  // The open GLB contains the matching closed transforms for the hinge and three flaps.
  const folds = useMemo(() => {
    const parts: THREE.Object3D[] = [];
    model.traverse((part) => {
      if (part.userData.closedQuaternion) parts.push(part);
    });
    return parts.map((part) => ({
      part,
      open: part.quaternion.clone(),
      start: part.position.clone(),
      shut: new THREE.Quaternion().fromArray(part.userData.closedQuaternion),
      end: new THREE.Vector3().fromArray(part.userData.closedPosition),
    }));
  }, [model]);

  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(), [closed, invalidate]);

  useFrame((_, delta) => {
    const target = Number(closed);
    const t = THREE.MathUtils.damp(progress.current, target, 8, Math.min(delta, 0.05));
    progress.current = instant || Math.abs(t - target) < 0.001 ? target : t;
    if (progress.current !== target) invalidate();
    for (const { part, open, start, shut, end } of folds) {
      const amount = progress.current;
      part.quaternion.slerpQuaternions(open, shut, amount);
      part.position.lerpVectors(start, end, amount);
    }
  });

  // The back of the open lid can cover cake hit areas as the box turns.
  return (
    <primitive
      object={model}
      scale={MODEL_SCALE}
      dispose={null}
      onClick={(event: ThreeEvent<MouseEvent>) => event.stopPropagation()}
    />
  );
}
