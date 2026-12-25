import { useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { breadAsset, type BreadId } from "@/lib/breads";
import { LOGO_PATHS, LOGO_VIEWBOX } from "@/lib/logo";
import { SlicedLoaf } from "./SlicedLoaf";
import { ContactShadow } from "./ContactShadow";
import { MODEL_SCALE } from "./models";

const smooth = (v: number) => THREE.MathUtils.smoothstep(v, 0, 1);
const { sin, cos, abs, PI } = Math;
const rings = 88, segments = 112;
const neck = 2.56;

const lift = .028;
const profiles = new WeakMap<THREE.Object3D, Float32Array>();

// Sample supporting planes of the rotated GLB. The film spans shallow dips
// in the crust, like a taut sheet, while following the shoulders and crown.
function profile(scene: THREE.Object3D, round: boolean) {
  const center = round ? .68 : 1;
  const cached = profiles.get(scene);
  if (cached) return cached;
  const planes = 48;
  const slopes = [-10,-4,-2,-1,-.5,-.25,-.12,0,.12,.25,.5,1,2,4,10];
  const bounds = new Float32Array(planes*slopes.length).fill(-Infinity);
  const directions = Array.from({length: planes}, (_,i) => i*2*PI/planes);
  scene.traverse(obj => {
    if (!(obj instanceof THREE.Mesh)) return;
    const points = obj.geometry.getAttribute("position");
    directions.forEach((angle, d) => {
      const cy = cos(angle), sz = sin(angle);
      for (let i=0; i<points.count; i++) {
        // The loaf turns 90 degrees around Y in the workshop.
        const x = points.getZ(i)*MODEL_SCALE/(round ? .86 : 1);
        const h = (points.getY(i)*MODEL_SCALE+lift-center)*cy - points.getX(i)*MODEL_SCALE*sz;
        for (let m=0; m<slopes.length; m++) {
          const k = d*slopes.length+m;
          bounds[k] = Math.max(bounds[k], h+slopes[m]*x);
        }
      }
    });
  });
  const result = new Float32Array(65*(segments+1)).fill(Infinity);
  for (let i=0; i<=64; i++) {
    const x = THREE.MathUtils.clamp((i-32)*2.23/32,-2.06,2.06);
    directions.forEach((angle,d) => {
      let distance = Infinity;
      for (let m=0; m<slopes.length; m++) {
        distance = Math.min(distance,bounds[d*slopes.length+m]-slopes[m]*x);
      }
      for (let j=0; j<=segments; j++) {
        const projection = cos(j*2*PI/segments-angle);
        const k = i*(segments+1)+j;
        if (projection>0) result[k] = Math.min(result[k],distance/projection);
      }
    });
  }
  profiles.set(scene,result);
  return result;
}

// Lay the bag on its long side. The sealed heel is pressed flat, while
// longitudinal pleats converge at the tie and open out into a loose fan.
function filmGeometry(scene: THREE.Object3D, round: boolean) {
  const center = round ? .68 : 1;
  const fit = profile(scene, round);
  const geo = new THREE.PlaneGeometry(1, 1, segments, rings);
  const pos = geo.getAttribute("position");
  const loose = pos.clone();
  const uv = geo.getAttribute("uv");
  for (let i = 0; i <= rings; i++) {
    const x = i < 4 ? -2.37 + .035*i : i <= 68 ? (i-36)*2.23/32
      : i <= 76 ? 2.23 + (i-68)*(neck-2.23)/8 : neck + (i-76)*.78/12;
    const heel = smooth(i/4);
    const gather = smooth((x-2.23)/(neck-2.23));
    const fan = Math.max(0, (x-neck)/.78);
    const row = THREE.MathUtils.clamp(i-4,0,64);
    for (let j = 0; j <= segments; j++) {
      const a = j*2*PI/segments;
      const c = cos(a), s = sin(a);
      const k = i*(segments+1)+j;
      const pleat = sin(14*a+.44*sin(3*x+4*a)) + .55*sin(23*a+2*x);
      const ripple = .006*sin(8*x+9*a) + .005*sin(16*x-17*a) + .005*cos(25*a+3*x)
        + .009*abs(sin(6*x+11*a)) + .004*sin(21*x-32*a);
      const r = fit[row*(segments+1)+j] + .027 + ripple
        + .023*abs(pleat)*smooth((x-1.82)/.52);
      const y = THREE.MathUtils.lerp(.78,center+r*c,heel);
      const z = r*s;
      const end = .093 + fan*(.58 + .135*pleat);
      const xx = x + fan*(.062*sin(5*a)+.04*cos(9*a)) + .013*gather*pleat;
      pos.setXYZ(k, xx, Math.max(.004, THREE.MathUtils.lerp(y,1.11+c*end+.09*fan,gather)),
        THREE.MathUtils.lerp(z,s*end*.88,gather));
      loose.setXYZ(k,xx,Math.max(.004,y),z);
      // The opposite face is read from the other side of the bag.
      // Keep the UV transition in the unprinted strip underneath.
      const front = a <= PI;
      uv.setXY(k, .5 + (front ? x : -x)/3.44, .5 + (front ? PI/2-a : a-3*PI/2)*.63);
    }
  }
  geo.morphAttributes.position = [loose];
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

function logo() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const scale = 820 / LOGO_VIEWBOX.w;
  ctx.translate(512,256);
  ctx.scale(scale,scale);
  ctx.translate(-LOGO_VIEWBOX.w/2,-LOGO_VIEWBOX.h/2);
  const paths = LOGO_PATHS.map(d => new Path2D(d));
  ctx.lineJoin = "round";
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = "#fff8dc";
  ctx.fillStyle = "#25432b";
  paths.forEach(path => ctx.stroke(path));
  paths.forEach(path => ctx.fill(path, "evenodd"));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

// Keep reflections on the folds while the unprinted film stays clear.
// Sampling the logo separately preserves opaque ink on transparent plastic.
function filmMaterial() {
  const map = logo();
  const material = new THREE.MeshStandardMaterial({
    map, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    roughness: .19, envMapIntensity: 1.4,
  });
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
      float rim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0);
      float shine = max(totalSpecular.r,max(totalSpecular.g,totalSpecular.b));
      float plastic = clamp(.052 + .58*rim + .86*shine, .04, .88);
      vec3 reflection = vec3(.88,.92,1.) * (.58 + rim + shine);
      gl_FragColor = vec4(mix(reflection,outgoingLight,diffuseColor.a),
                          mix(plastic,1.,diffuseColor.a));
    `);
  };
  return material;
}

// A loop of gold cord pinched around the neck, with a knotted crossing
// and two short loose tails. The draw range follows the cord as it ties.
function tieGeometry() {
  const path: THREE.Vector3[] = [];
  for (let i=0;i<=64;i++) {
    const t = i/64;
    path.push(new THREE.Vector3(.085*(t-.5),.127*sin(t*4*PI),.127*cos(t*4*PI)));
  }
  for (let i=0;i<=48;i++) {
    const a = i*PI/24;
    path.push(new THREE.Vector3(.056*(sin(a)+2*sin(2*a)),.054*(cos(a)-2*cos(2*a)+1),.17-.055*sin(3*a)));
  }
  path.push(new THREE.Vector3(-.09,-.1,.23),new THREE.Vector3(-.19,-.32,.31));
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),192,.026,8);
  const tail = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0,0,.17), new THREE.Vector3(.08,-.12,.25),new THREE.Vector3(.13,-.25,.29)
  ]),24,.024,8);
  return [g,tail];
}

function Bag({ animate, scene, round }: { round: boolean; animate: boolean; scene: THREE.Object3D }) {
  const film = useMemo(() => filmGeometry(scene, round), [scene, round]);
  const material = useMemo(() => filmMaterial(), []);
  const ties = useMemo(() => tieGeometry(), []);
  const mesh = useRef<THREE.Mesh>(null);
  const t = useRef(animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1);
  const invalidate = useThree(s => s.invalidate);
  useEffect(() => {
    invalidate();
    return () => {
      material.map?.dispose();
      material.dispose();
      film.dispose();
      ties.forEach(g => g.dispose());
    };
  }, [invalidate, material, film, ties]);
  useFrame((_, delta) => {
    if (!mesh.current || t.current >= 1) return;
    t.current = Math.min(1,t.current + Math.min(delta,.05)/1.65);
    const cover = smooth(t.current/.54);
    film.setDrawRange(0, Math.floor(cover*rings)*segments*6);
    mesh.current.morphTargetInfluences![0] = 1-smooth((t.current-.49)/.28);
    ties.forEach((g,i) => {
      const amount = smooth((t.current-.74-i*.16)/(i ? .1 : .26));
      g.setDrawRange(0, Math.floor(amount*g.index!.count/3)*3);
    });
    invalidate();
  });
  return (
    <>
      <mesh ref={mesh} args={[film, material]} renderOrder={2} />
      <group position={[neck,1.11,0]}>
        {ties.map((geometry,i) => (
          <mesh key={i} geometry={geometry}>
            <meshStandardMaterial color="#edaa38" metalness={.68} roughness={.3} />
          </mesh>
        ))}
      </group>
    </>
  );
}

export function Loaf({ id, packed, animate, sliced }: {
  id: BreadId; packed: boolean; animate: boolean; sliced: boolean;
}) {
  const { scene } = useGLTF(breadAsset(id, "glb"), false);
  const round = id === "masa-madre";
  const stretch = sliced ? 1.058 : 1;
  return (
    <group position-x={packed ? -.5 : 0} rotation-y={packed ? -.08 : .68}>
      {packed && <ContactShadow cols={(round ? 3.32 : 4.13)*stretch} rows={round ? 3.32 : 1.77} circular={round} rounded />}
      <group position-y={packed ? lift : 0}>
        <SlicedLoaf scene={scene} sliced={sliced} packed={packed} round={round} />
      </group>
      {packed && <group scale-x={(round ? .86 : 1)*stretch}>
        <Bag animate={animate} scene={scene} round={round} />
      </group>}
    </group>
  );
}
