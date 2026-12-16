"use client";

import { useTexture } from "@react-three/drei";
import * as THREE from "three";

export function Worktop() {
  const wood = useTexture("/img/roble.webp", (map) => {
    map.colorSpace = THREE.SRGBColorSpace;
  });
  return (
    <mesh receiveShadow position={[-1.1, -0.245, 0.7]}>
      <boxGeometry args={[13, 0.46, 13]} />
      <meshStandardMaterial
        map={wood}
        color="#c5cbd6"
        bumpMap={wood}
        bumpScale={0.006}
        roughness={0.83}
      />
    </mesh>
  );
}
