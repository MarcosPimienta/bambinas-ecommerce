"use client";

import { Environment } from "@react-three/drei";
import { asset } from "@/lib/asset";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { type RefObject, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import * as THREE from "three";
import { boxLayout } from "@/lib/catalog";
import { useBuilder } from "@/store/builder";
import { CardboardBox } from "./CardboardBox";
import { Worktop } from "./Workshop";
import { Torticas } from "./Torticas";

const TARGET = new THREE.Vector3(0, 1.34, 0);
const VIEW = new THREE.Vector3(1.03, 3.18, 5.5).normalize();

const MAX_ZOOM = 3;
const SHOW_WORKTOP = false;
type WorkshopProps = { workshop: RefObject<HTMLDivElement | null> };

// Crop both layers around the stage center. Moving the camera itself would
// shift the box relative to the table in the photograph.
function frameZoom(
  cam: THREE.PerspectiveCamera,
  scale: number,
  size: { width: number; height: number },
  layer: HTMLDivElement | null,
) {
  const { width, height } = size;
  const halfHeight = cam.position.distanceTo(TARGET) * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const drop = 0.86 * Math.min(1, scale - 1) * Math.hypot(VIEW.x, VIEW.z);
  const offsetY = (drop / (2 * halfHeight)) * height * scale;
  cam.zoom = scale;
  cam.setViewOffset(width, height, 0, offsetY, width, height);

  if (layer) {
    const x = (1 - scale) * width / 2;
    const y = (1 - scale) * height / 2 - offsetY;
    layer.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  }
}

/** Keep the viewing direction fixed and shift the centre from the lid to the cakes. */
function CameraFit({ zoom, workshop }: WorkshopProps & { zoom: number }) {
  const { camera, size, invalidate } = useThree();
  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const vertical = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const horizontal = vertical * size.width / size.height;
    const distance = Math.max(3.05 / horizontal + 0.85, 3.16 / vertical);
    cam.position.copy(TARGET).addScaledVector(VIEW, distance);
    cam.lookAt(TARGET);
    frameZoom(cam, cam.zoom, size, workshop.current);
    invalidate();
  }, [camera, size, invalidate, workshop]);
  useEffect(() => invalidate(), [zoom, invalidate]);
  useFrame(({ camera }, delta) => {
    const cam = camera as THREE.PerspectiveCamera;
    if (cam.zoom === zoom) return;
    const next = THREE.MathUtils.damp(cam.zoom, zoom, 16, Math.min(delta, 0.05));
    const instant = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const value = instant || Math.abs(zoom - next) < 0.002 ? zoom : next;
    frameZoom(cam, value, size, workshop.current);
    invalidate();
  });
  return null;
}

function Lights() {
  const light = useRef<THREE.DirectionalLight>(null);
  useEffect(() => {
    const cam = light.current?.shadow.camera;
    if (!cam) return;
    Object.assign(cam, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 18 });
    cam.updateProjectionMatrix();
  }, []);
  return (
    <>
      <Suspense fallback={null}>
        <Environment files={asset("/img/surfaces/workshop.hdr")} environmentIntensity={0.49} />
      </Suspense>
      <hemisphereLight args={["#fff5eb", "#ba8a62", 0.53]} />
      <directionalLight
        ref={light}
        position={[6, 8, 1]}
        intensity={2.1}
        color="#FFF1DC"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.00018}
        shadow-normalBias={0.004}
        shadow-radius={3}
      />
      <directionalLight position={[-5, 3, -4]} intensity={0.78} color="#ff9954" />
      <directionalLight position={[-1, 3, 6]} intensity={0.42} color="#ffeedb" />
    </>
  );
}

/** The GLB floor is 0.5 mm below the origin. Soften the contact under its footprint. */
function ContactShadow() {
  const size = useBuilder((s) => s.size);
  const { cols, rows } = boxLayout(size);
  return (
    <group position-y={-0.01} rotation-x={-Math.PI / 2}>
      <mesh>
        <planeGeometry args={[cols + 1, rows + 1]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          uniforms={{ halfSize: { value: new THREE.Vector2(cols / 2, rows / 2) } }}
          vertexShader={`
            varying vec2 point;
            void main() {
              point = position.xy;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
            }
          `}
          fragmentShader={`
            varying vec2 point;
            uniform vec2 halfSize;
            void main() {
              float d = length(max(abs(point) - halfSize, 0.));
              gl_FragColor = vec4(0.11, 0.038, 0.01, 0.74 * exp(-13.0 * d));
            }
          `}
        />
      </mesh>
    </group>
  );
}

/** Turn the assembly about the centre of the box, leaving the worktop in world space. */
function Turntable({ magnify }: { magnify: (factor: number) => void }) {
  const group = useRef<THREE.Group>(null);
  const { gl, camera, invalidate } = useThree();

  useEffect(() => {
    const canvas = gl.domElement;
    const box = group.current;
    if (!box) return;
    const points = new Map<number, THREE.Vector2>();
    let origin = 0;
    let angle = 0;
    let moved = false;
    const span = () => {
      const [first, second] = points.values();
      return Math.max(1, first.distanceTo(second));
    };
    const down = (event: PointerEvent) => {
      if (event.button !== 0 || points.size >= 2) return;
      canvas.setPointerCapture(event.pointerId);
      points.set(event.pointerId, new THREE.Vector2(event.clientX, event.clientY));
      origin = event.clientX;
      angle = box.rotation.y;
      moved = points.size > 1;
    };
    const move = (event: PointerEvent) => {
      const point = points.get(event.pointerId);
      if (!point) return;
      const previous = points.size === 2 ? span() : 0;
      point.set(event.clientX, event.clientY);
      if (previous) {
        magnify(span() / previous);
        return;
      }
      const dx = event.clientX - origin;
      if (!moved && Math.abs(dx) < 6) return;
      moved = true;
      box.rotation.y = angle + (dx / canvas.clientWidth) * 2 * Math.PI;
      invalidate();
    };
    const end = (event: PointerEvent) => {
      if (!points.delete(event.pointerId)) return;
      const remaining = points.values().next().value;
      if (remaining) {
        origin = remaining.x;
        angle = box.rotation.y;
      }
    };
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) return;
      const dy = event.deltaY * (event.deltaMode === 1 ? 16 : 1);
      if (dy > 0 && camera.zoom === 1) return;
      event.preventDefault();
      magnify(Math.exp(-THREE.MathUtils.clamp(dy, -240, 240) * 0.0025));
    };
    const click = (event: MouseEvent) => {
      // A drag that finishes back on its starting cake is still a drag.
      if (moved) event.stopPropagation();
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("lostpointercapture", end);
    canvas.addEventListener("wheel", wheel, { passive: false });
    canvas.addEventListener("click", click, true);
    return () => {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("lostpointercapture", end);
      canvas.removeEventListener("wheel", wheel);
      canvas.removeEventListener("click", click, true);
    };
  }, [gl, camera, invalidate, magnify]);

  return (
    <group ref={group}>
      <ContactShadow />
      <CardboardBox />
      <Torticas />
    </group>
  );
}

export default function BoxScene({ workshop }: WorkshopProps) {
  const [zoom, setZoom] = useState(1);
  const magnify = useCallback((factor: number) => {
    setZoom((value) => THREE.MathUtils.clamp(value * factor, 1, MAX_ZOOM));
  }, []);

  return (
    <>
      <Canvas
        shadows="percentage"
        frameloop="demand"
        dpr={[1, 2]}
        camera={{ fov: 26, near: 0.1, far: 100 }}
        gl={{ antialias: true, alpha: true, toneMappingExposure: 1.05 }}
      >
        <Lights />
        <Suspense fallback={null}>
          {SHOW_WORKTOP && <Worktop />}
          <Turntable magnify={magnify} />
        </Suspense>
        <CameraFit zoom={zoom} workshop={workshop} />
      </Canvas>
      <div className="stage__zoom" role="group" aria-label="Zoom de la caja">
        <button type="button" aria-label="Alejar" disabled={zoom === 1} onClick={() => magnify(0.8)}>−</button>
        <button type="button" aria-label="Restablecer zoom" title="Restablecer zoom" onClick={() => setZoom(1)}>
          {Math.round(zoom * 100)}%
        </button>
        <button type="button" aria-label="Acercar" disabled={zoom === MAX_ZOOM} onClick={() => magnify(1.25)}>+</button>
      </div>
    </>
  );
}
