"use client";

import { Environment } from "@react-three/drei";
import { asset } from "@/lib/asset";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { type ReactNode, type RefObject, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import * as THREE from "three";
import { boxLayout } from "@/lib/catalog";
import { useBuilder } from "@/store/builder";
import { breads, type BreadId } from "@/lib/breads";
import { type CartItem, useCart } from "@/store/cart";
import { ContactShadow } from "./ContactShadow";
import { Loaf } from "./Parcel";
import { CardboardBox, BoxModel } from "./CardboardBox";
import { Worktop } from "./Workshop";
import { Torticas } from "./Torticas";

const TARGET = new THREE.Vector3(0, 1.34, 0);
const VIEW = new THREE.Vector3(1.03, 3.18, 5.5).normalize();

const MAX_ZOOM = 3;
const SHOW_WORKTOP = false;
type Selection = { preview: "box" | "bread" | null; bread: BreadId; sliced: boolean; wrapping: string | null };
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

function useProducts({preview, bread}: Selection) {
  const items = useCart(s => s.items);
  const size = useBuilder(s => s.size);
  const parcels = items.flatMap(item => Array.from({length: item.qty}, (_, i) => ({
    item, label: "bread" in item ? breads[item.bread].name : "Caja x" + item.size, key: item.id + "-" + i, width: "bread" in item ? 5.95 : boxLayout(item.size).cols + .25,
  })));
  const entries = preview === null ? parcels : [...parcels, {
    item: null, label: preview === "bread" ? breads[bread].name : "Caja x" + size, key: "preview", width: preview === "bread" ? 5.1 : boxLayout(size).cols + .25,
  }];
  return entries;
}

type TableProps = {
  entries: ReturnType<typeof useProducts>;
  selected: number;
  select: (index: number) => void;
  selection: Selection;
};

type Placement = { x: number; z: number };

function Product({ x, z, active, turn, pick, children }: Placement & {
  active: boolean;
  turn: RefObject<THREE.Group | null>;
  pick: () => void;
  children: ReactNode;
}) {
  const root = useRef<THREE.Group>(null);
  const invalidate = useThree(state => state.invalidate);
  const [start] = useState({ x, z });
  useLayoutEffect(() => invalidate(), [x, z, invalidate]);
  useFrame((_, delta) => {
    const group = root.current;
    if (!group) return;
    const pos = group.position;
    const distance = Math.hypot(pos.x - x, pos.z - z);
    if (!distance) return;
    const snap = distance < .001 || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = snap ? 1 : 1 - Math.exp(-10 * Math.min(delta, .06));
    pos.set(THREE.MathUtils.lerp(pos.x, x, t), 0, THREE.MathUtils.lerp(pos.z, z, t));
    if (!snap) invalidate();
  });

  return (
    <group ref={root} position={[start.x, 0, start.z]}
      onClick={event => {
        event.stopPropagation();
        if (!active && event.delta < 6) pick();
      }}>
      <group ref={active ? turn : null} rotation-y={active ? undefined : 0}>
        {children}
      </group>
    </group>
  );
}

// Slide along the camera's horizontal axis without changing viewing distance.
function placement(across: number, depth = 0): Placement {
  const length = Math.hypot(VIEW.x, VIEW.z);
  return {
    x: (across * VIEW.z + depth * VIEW.x) / length,
    z: (depth * VIEW.z - across * VIEW.x) / length,
  };
}

function focusLayout(entries: TableProps["entries"], selected: number) {
  const positions: Placement[] = [];
  positions[selected] = placement(0);
  // Reserve enough space for the central product to turn through its diagonal.
  const radius = Math.hypot(entries[selected].width, 2.4) / 2;
  for (const side of [-1, 1]) {
    let edge = radius;
    for (let step = 1; step <= entries.length / 2; step++) {
      const index = (selected + side * step + entries.length) % entries.length;
      if (step * 2 === entries.length && Math.sign(index - selected) !== side) continue;
      const width = entries[index].width;
      positions[index] = placement(side * (edge + .35 + width / 2));
      edge += width + .35;
    }
  }
  return positions;
}

function Table({ entries, selected, select, selection: {preview, bread, sliced, wrapping}, turn }: TableProps & {
  turn: RefObject<THREE.Group | null>;
}) {
  const focused = selected >= 0 ? focusLayout(entries, selected) : null;
  const columns = Math.max(1, Math.ceil(Math.sqrt(entries.length * .66)));
  const rows = Array.from({length: Math.ceil(entries.length / columns)}, (_, i) =>
    entries.slice(i * columns, (i+1)*columns));
  const widths = rows.map(row => row.reduce((w, e) => w + e.width + .35, -.35));
  const rowPitch = entries.some(({item}) => item ? "bread" in item && item.bread === "masa-madre" : preview === "bread" && bread === "masa-madre") ? 4.35 : 3.25;
  const depth = (rows.length-1)*rowPitch + 2.4;
  const scale = Math.min(1, 6.1 / Math.hypot(Math.max(0,...widths), depth));
  return (
    <group scale={scale}>
      {rows.flatMap((row,r) => {
        let left = -widths[r]/2;
        return row.map(({item,key,width}, column) => {
          const index = r * columns + column;
          const active = entries.length === 1 || selected === index;
          const x = left + width/2;
          left += width + .35;
          const loaf = item ? "bread" in item : preview === "bread";
          return (
            <Product key={key} active={active} turn={turn} pick={() => select(index)}
              {...(focused?.[index] ?? placement(x, (r - (rows.length - 1) / 2) * rowPitch))}>
              {!loaf && <ContactShadow cols={width-.25} rows={2} />}
              <Suspense fallback={null}>
                {item ? "bread" in item
                  ? <Loaf id={item.bread} sliced={!!item.sliced} packed animate={wrapping===key} />
                  : <BoxModel size={item.size} closed />
                  : preview === "bread"
                    ? <Loaf key={bread} id={bread} sliced={sliced} packed={false} animate={false} />
                    : <><CardboardBox /><Torticas editable={active} /></>}
              </Suspense>
            </Product>
          );
        });
      })}
    </group>
  );
}

function Turntable({ magnify, ...table }: TableProps & { magnify: (factor: number) => void }) {
  const group = useRef<THREE.Group>(null);
  const { gl, camera, invalidate } = useThree();

  useEffect(() => {
    const canvas = gl.domElement;
    let box: THREE.Group | null = null;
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
      box = group.current;
      angle = box?.rotation.y ?? 0;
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
      if (!box || box !== group.current) return;
      box.rotation.y = angle + (dx / canvas.clientWidth) * 2 * Math.PI;
      invalidate();
    };
    const end = (event: PointerEvent) => {
      if (!points.delete(event.pointerId)) return;
      const remaining = points.values().next().value;
      if (remaining) {
        origin = remaining.x;
        angle = box?.rotation.y ?? 0;
      }
    };
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) return;
      const dy = event.deltaY * (event.deltaMode === 1 ? 16 : 1);
      if (dy > 0 && camera.zoom <= 1) return;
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

  return <Table {...table} turn={group} />;
}

type SceneProps = WorkshopProps & Selection & {
  canRemove: boolean;
  focus: string | null;
  onFocus: (key: string | null, item: CartItem | null) => void;
};

export default function BoxScene({ workshop, canRemove, focus, onFocus, ...selection }: SceneProps) {
  const entries = useProducts(selection);
  const multiple = entries.length > 1;
  const [zoom, setZoom] = useState(1);
  const selected = multiple ? entries.findIndex(entry => entry.key === focus) : -1;
  const overview = multiple && selected < 0;
  const select = (index: number) => {
    const entry = entries[index];
    onFocus(entry?.key ?? null, entry?.item ?? null);
  };
  const step = (direction: number) => select(overview
    ? direction === 1 ? 0 : entries.length - 1
    : (selected + direction + entries.length) % entries.length);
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
          <Turntable magnify={magnify} selection={selection} entries={entries} selected={selected} select={select} />
        </Suspense>
        <CameraFit zoom={zoom} workshop={workshop} />
      </Canvas>
      {multiple && (
        <div className="stage__products" role="group" aria-label="Productos en la mesa">
          <button type="button" aria-label="Producto anterior" onClick={() => step(-1)}>‹</button>
          {selected >= 0 && <button type="button" onClick={() => select(-1)}>Ver todos</button>}
          <button type="button" aria-label="Producto siguiente" onClick={() => step(1)}>›</button>
        </div>
      )}
      <div className="stage__hint" aria-live="polite">
        {overview ? "Toca un producto para girarlo" : <>
          {selected >= 0 && entries[selected].label + " · "}Arrastra para girar
          {canRemove && (!multiple || focus === "preview") && " · Toca una tortica para quitarla"}
        </>}
      </div>
      <div className="stage__zoom" role="group" aria-label="Zoom de la mesa">
        <button type="button" aria-label="Alejar" disabled={zoom === 1} onClick={() => magnify(0.8)}>−</button>
        <button type="button" aria-label="Restablecer zoom" title="Restablecer zoom" onClick={() => setZoom(1)}>
          {Math.round(zoom * 100)}%
        </button>
        <button type="button" aria-label="Acercar" disabled={zoom === MAX_ZOOM} onClick={() => magnify(1.25)}>+</button>
      </div>
    </>
  );
}
