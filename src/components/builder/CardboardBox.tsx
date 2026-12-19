"use client";

import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useSurfaces } from "./surfaces";
import { useTexture } from "@react-three/drei";
import { asset } from "@/lib/asset";
import { STICKERS, stickerColor } from "@/lib/catalog";
import { useBuilder } from "@/store/builder";
import { MODEL_SCALE, useModel } from "./models";

export function CardboardBox() {
  const size = useBuilder((s) => s.size);
  const color = useBuilder((s) => s.color);
  const closed = useBuilder((s) => s.closed);
  const model = useModel(`caja-${size}-kraft-alegria`);
  const [grain, finish] = useSurfaces();
  const seal = useRef<THREE.Group>(null);
  const labels = useTexture(STICKERS.map((s) => asset(`/img/sello-${s.id}.webp`)), (textures) => {
    for (const texture of textures) texture.colorSpace = THREE.SRGBColorSpace;
  });
  const sticker = stickerColor(color);
  // Fold the top third of a 48 mm circular label over the lid.
  const sealGeometry = useMemo(() => {
    const sheet = new THREE.PlaneGeometry(48, 48, 1, 3);
    const vertices = sheet.getAttribute("position");
    for (let i = 0; i < vertices.count; i++) {
      const y = vertices.getY(i) - 8;
      vertices.setXYZ(i, vertices.getX(i), Math.min(y, 0), -Math.max(y, 0));
    }
    sheet.setAttribute("uv1", sheet.getAttribute("uv"));
    return sheet;
  }, []);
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
  useEffect(() => invalidate(), [closed, color, invalidate]);

  useFrame((_, delta) => {
    const target = Number(closed);
    const t = THREE.MathUtils.damp(progress.current, target, 8, Math.min(delta, 0.05));
    progress.current = instant || Math.abs(t - target) < 0.001 ? target : t;
    if (seal.current) seal.current.visible = progress.current === 1;
    if (progress.current !== target) invalidate();
    for (const { part, open, start, shut, end } of folds) {
      const amount = progress.current;
      part.quaternion.slerpQuaternions(open, shut, amount);
      part.position.lerpVectors(start, end, amount);
    }
  });

  // The back of the open lid can cover cake hit areas as the box turns.
  return (
    <group scale={MODEL_SCALE} onClick={(event: ThreeEvent<MouseEvent>) => event.stopPropagation()}>
      <primitive object={model} dispose={null} />
      <group ref={seal} scale={0.001} visible={false}>
        <mesh receiveShadow position={[0, 36.7, 56]} geometry={sealGeometry}>
          <meshStandardMaterial
            map={labels[STICKERS.indexOf(sticker)]}
            alphaTest={0.5}
            flatShading
            normalMap={grain}
            normalScale={[0.12, 0.12]}
            roughnessMap={finish}
            roughness={0.43}
          />
        </mesh>
      </group>
    </group>
  );
}
