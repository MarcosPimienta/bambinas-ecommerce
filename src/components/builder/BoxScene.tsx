"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useEffect, useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { boxLayout } from "@/lib/catalog";
import { useBuilder } from "@/store/builder";
import { CardboardBox, boxDims } from "./CardboardBox";
import { Torticas } from "./Torticas";

const TARGET = new THREE.Vector3(0, 0.85, 0);

/** Moves the camera back far enough for the whole box (and its open lid) to fit the view. */
function CameraFit() {
  const size = useBuilder((s) => s.size);
  const { camera, size: viewport } = useThree();
  const controls = useThree((s) => s.controls) as unknown as { update: () => void } | null;

  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const { cols, rows } = boxLayout(size);
    const d = boxDims(cols, rows);
    const v = THREE.MathUtils.degToRad(cam.fov) / 2;
    const h = Math.atan(Math.tan(v) * (viewport.width / viewport.height));
    const width = 2 * d.outerHalfW * 1.25;
    const height = d.wallHeight + 2 * d.outerHalfD + 1.1;
    const dist = Math.max(width / 2 / Math.tan(h) + d.halfD, height / 2 / Math.tan(v) + d.halfD * 0.6, 6.2);
    cam.position.sub(TARGET).setLength(dist).add(TARGET);
    cam.updateProjectionMatrix();
    controls?.update();
  }, [size, camera, viewport.width, viewport.height, controls]);

  return null;
}

function Lights() {
  const light = useRef<THREE.DirectionalLight>(null);
  useEffect(() => {
    const cam = light.current?.shadow.camera;
    if (!cam) return;
    Object.assign(cam, { left: -6, right: 6, top: 6, bottom: -6 });
    cam.updateProjectionMatrix();
  }, []);
  return (
    <>
      <hemisphereLight args={["#FFF8EC", "#B9A27E", 1.6]} />
      <directionalLight
        ref={light}
        position={[4, 9, 5]}
        intensity={2.4}
        color="#FFF1DC"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-radius={6}
      />
      <directionalLight position={[-5, 4, -3]} intensity={0.5} color="#E9F0FF" />
    </>
  );
}

export default function BoxScene() {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ fov: 32, position: [0, 3.7, 4.9], near: 0.1, far: 100 }}
      gl={{ antialias: true, alpha: true, toneMappingExposure: 1.05 }}
    >
      <Lights />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <shadowMaterial opacity={0.18} />
      </mesh>
      <CardboardBox />
      <Torticas />
      <OrbitControls
        makeDefault
        target={TARGET}
        enableDamping
        enablePan={false}
        minPolarAngle={0.25}
        maxPolarAngle={1.35}
        minDistance={4}
        maxDistance={22}
      />
      <CameraFit />
    </Canvas>
  );
}
