import { useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { asset } from "@/lib/asset";

const files = ["kraft", "wax", "sponge", "icing"].flatMap((kind) =>
  ["normal", "orm"].map((map) => asset(`/img/surfaces/${kind}-${map}.webp`)),
);

class DetailLoader extends THREE.TextureLoader {
  override load(...args: Parameters<THREE.TextureLoader["load"]>) {
    const map = super.load(...args);
    map.channel = 1;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 4;
    return map;
  }
}

export function useSurfaces() {
  return useLoader(DetailLoader, files);
}

const materials = new WeakMap<THREE.Material, THREE.MeshStandardMaterial>();

// Independent detail UVs leave the original label atlas and banana gloss intact.
// Box coordinates are millimetres, cake and paper positions are quantized to ±1.
function detailUV(geometry: THREE.BufferGeometry, kraft: boolean) {
  if (geometry.hasAttribute("uv1")) return;
  const pos = geometry.getAttribute("position");
  const uv = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
  // Project each flat carton panel along its thinnest axis to avoid stretched fibers.
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const size = geometry.boundingBox!.getSize(new THREE.Vector3());
  const side = size.x < Math.min(size.y, size.z);
  const horizontal = size.y < Math.min(size.x, size.z);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (kraft) uv.setXY(i, (side ? z : x) / 48, (horizontal ? z : y) / 48);
    else uv.setXY(i, (x + 0.63 * y) * 0.72, (z - 0.81 * y) * 0.72);
  }
  geometry.setAttribute("uv1", uv);
}

// Wrap the diffuse lobe for porous foods. Thin wax paper also picks up light
// from behind. Keep the existing shadow, specular and clearcoat calculations.
function soften(m: THREE.MeshStandardMaterial, paper: boolean) {
  m.customProgramCacheKey = () => paper ? "wax-light" : "crumb-light";
  m.onBeforeCompile = (shader) => {
    const diffuse = paper
      ? "mix(dotNL, abs(dot(geometryNormal, directLight.direction)), 0.32)"
      : "saturate((dot(geometryNormal, directLight.direction) + 0.24) / 1.24)";
    const lighting = THREE.ShaderChunk.lights_physical_pars_fragment.replace(
      "reflectedLight.directDiffuse += irradiance * diffuseBRDF",
      `reflectedLight.directDiffuse += directLight.color * ${diffuse} * diffuseBRDF`,
    );
    shader.fragmentShader = shader.fragmentShader.replace("#include <lights_physical_pars_fragment>", lighting);
  };
}

export function finishMesh(mesh: THREE.Mesh, name: string, maps: THREE.Texture[]) {
  const source = mesh.material;
  if (!(source instanceof THREE.MeshStandardMaterial)) return;
  const kraft = name.startsWith("caja-");
  const paper = name === "papel";
  detailUV(mesh.geometry, kraft);
  const cached = materials.get(source);
  if (cached) {
    mesh.material = cached;
    return;
  }

  const m = source.clone();
  const crumb = /bizcocho|sponge|vainilla|miga|nut meal|kernel|tostada|cáscara|costra/i.test(m.name);
  const cream = /quesito|crema/i.test(m.name);
  const index = kraft ? 0 : paper ? 2 : crumb ? 4 : 6;
  if (kraft) {
    m.color.multiplyScalar(0.78);
    if (m.map) {
      // The dark green print is smoother than the uncoated kraft underneath.
      m.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
          roughnessFactor *= mix(0.72, 1.0, smoothstep(0.05, 0.32, diffuseColor.r));`,
        );
      };
    }
  }
  m.normalMap = maps[index];
  m.normalScale.setScalar(kraft ? 0.32 : paper ? 0.22 : crumb ? 0.84 : 0.95);
  m.aoMap = maps[index + 1];
  if (!m.roughnessMap) {
    m.roughnessMap = m.aoMap;
    m.roughness = kraft ? 0.94 : paper ? 0.72 : crumb ? 0.88 : cream ? 0.5 : m.roughness * 1.24;
  }
  if (paper || crumb || cream) soften(m, paper);
  if (paper) {
    m.depthWrite = false;
    m.forceSinglePass = true;
  }
  materials.set(source, m);
  mesh.material = m;
}
