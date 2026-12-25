import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { MODEL_SCALE } from "./models";
import { ContactShadow } from "./ContactShadow";

const smooth = (x: number) => THREE.MathUtils.smoothstep(x, 0, 1);

// Trace the upper perimeter of each cut face with a narrow strip of crust.
function prepare(source: THREE.Object3D) {
  const piece = source.clone();
  const bounds = new THREE.Box3().setFromObject(piece);
  const center = bounds.getCenter(new THREE.Vector3());
  const strip: number[] = [];
  const floor: number[] = [];
  piece.traverse(child => {
    if (!(child instanceof THREE.Mesh)) return;
    const vertices = child.geometry.getAttribute("position");
    if (!child.material.name.startsWith("Miga")) {
      for (let i = 0; i < vertices.count; i++) {
        floor.push(vertices.getZ(i), vertices.getY(i));
      }
      return;
    }
    const edges = new THREE.EdgesGeometry(child.geometry);
    const p = edges.getAttribute("position");
    for (let i = 0; i < p.count; i += 2) {
      if (p.getZ(i) < center.z || p.getY(i) < center.y * .7) continue;
      const v = (k: number, side: number) =>
        [p.getX(k), p.getY(k) + .00048, p.getZ(k) + side * .00085];
      strip.push(...v(i,-1), ...v(i,1), ...v(i+1,1), ...v(i,-1), ...v(i+1,1), ...v(i+1,-1));
    }
    edges.dispose();
  });
  const guide = new THREE.BufferGeometry();
  guide.setAttribute("position", new THREE.Float32BufferAttribute(strip, 3));
  return { piece, guide, floor, center, width: bounds.max.x - bounds.min.x, thickness: bounds.max.z - bounds.min.z };
}

export function SlicedLoaf({ scene, sliced, packed, round }: {
  scene: THREE.Group; sliced: boolean; packed: boolean; round: boolean;
}) {
  const parts = useMemo(() => [...scene.children].sort((a,b) => a.name.localeCompare(b.name)).map(prepare), [scene]);
  const root = useRef<THREE.Group>(null);
  const instant = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const lastFrame = useRef(-1);
  const progress = useRef(packed && sliced ? 1 : 0);
  const invalidate = useThree(s => s.invalidate);
  const target = Number(sliced);
  useLayoutEffect(() => invalidate(), [target, invalidate]);
  useFrame((_, dt) => {
    if (!root.current) return;
    if (lastFrame.current === target) return;
    const step = Math.min(dt, .05);
    const t = instant || packed ? target : THREE.MathUtils.clamp(
      progress.current + (sliced ? step / 1.95 : -step / 1.1), 0, 1,
    );
    progress.current = t;
    lastFrame.current = t;
    const fan = packed ? 0 : smooth((t-.39)/.61);
    const angle = fan * 43 * Math.PI / 180;
    const sin = Math.sin(angle), cos = Math.cos(angle);
    const gap = packed ? .00092 * t : .0016 * smooth((t-.35)/.21);
    const shift = -.051 * sin;
    parts.forEach(({floor, center, guide}, i) => {
      const [body, shadow] = root.current!.children[i].children;
      let rise = 0;
      if (angle) {
        rise = -Infinity;
        for (let k=0; k<floor.length; k+=2) rise = Math.max(rise, floor[k]*sin-floor[k+1]*cos);
      }
      // Equal plane spacing along the cut normal keeps adjacent faces from intersecting.
      const z = shift + rise*sin/cos + (i-(parts.length-1)/2)*gap;
      body.children[0].rotation.x = angle;
      body.children[1].rotation.x = angle;
      body.position.set(z * MODEL_SCALE,rise * MODEL_SCALE,0);
      shadow.position.x = (center.z*cos + z) * MODEL_SCALE;
      shadow.scale.x = 1/cos;
      const line = body.children[1];
      line.visible = !packed && t > 0 && t < .58;
      if (line.visible) guide.setDrawRange(0, 6*Math.floor(guide.attributes.position.count/6*smooth(t*4-i/parts.length)));
    });
    if (t !== target) invalidate();
  });
  return (
    <group ref={root}>
      {parts.map(({piece,guide,width,thickness}) => (
        <group key={piece.name}>
          <group rotation-y={Math.PI/2} scale={MODEL_SCALE}>
            <primitive object={piece} dispose={null} />
            <mesh geometry={guide} visible={false} raycast={() => null}>
              <meshBasicMaterial color="#683212" side={THREE.DoubleSide} />
            </mesh>
          </group>
          <group visible={!packed}>
            <ContactShadow cols={thickness*MODEL_SCALE} rows={width*MODEL_SCALE*(round ? .79 : .87)} rounded />
          </group>
        </group>
      ))}
    </group>
  );
}
