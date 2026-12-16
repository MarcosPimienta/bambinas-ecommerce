import { useGLTF } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import { asset } from "@/lib/asset";

// One scene unit is a 54 mm slot. GLB world coordinates are metres.
export const MODEL_SCALE = 1 / 0.054;

export function useModel(name: string) {
  const { scene } = useGLTF(asset(`/img/3D-models/web/${name}.glb`), false);
  return useMemo(() => {
    // Each slot owns its transforms. Keep the loader's geometry and textures shared.
    const model = scene.clone();
    model.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.castShadow = name !== "papel";
      object.receiveShadow = true;
    });
    return model;
  }, [scene, name]);
}
