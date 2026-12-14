"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { boxColor, boxLayout } from "@/lib/catalog";
import { LOGO_PATHS, LOGO_VIEWBOX } from "@/lib/logo";
import { useBuilder } from "@/store/builder";
import { useBrandFonts, type BrandFonts } from "./useBrandFonts";

export const CELL = 1;
const PAD = 0.1;
const T = 0.05;
const WALL_H = 0.62;
const LID_OPEN = -1.92;
const GREEN = "#34452C";
const CREAM = "#F5E6C9";

export function boxDims(cols: number, rows: number) {
  const halfW = (cols * CELL) / 2 + PAD;
  const halfD = (rows * CELL) / 2 + PAD;
  return { halfW, halfD, outerHalfW: halfW + T, outerHalfD: halfD + T, wallHeight: WALL_H };
}

let logoPaths: Path2D[] | null = null;
function drawLogo(g: CanvasRenderingContext2D, cx: number, cy: number, width: number, color: string) {
  logoPaths ??= LOGO_PATHS.map((d) => new Path2D(d));
  const s = width / LOGO_VIEWBOX.w;
  g.save();
  g.translate(cx - width / 2, cy - (LOGO_VIEWBOX.h * s) / 2);
  g.scale(s, s);
  g.fillStyle = color;
  logoPaths.forEach((p) => g.fill(p));
  g.restore();
}

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = Math.max(2, Math.round(h));
  draw(c.getContext("2d")!, c.width, c.height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function useTextures(ext: string, lidW: number, lidD: number, frontW: number, fonts: BrandFonts) {
  const tex = useMemo(() => {
    const front = canvasTexture(1024, (1024 * WALL_H) / frontW, (g, w, h) => {
      g.fillStyle = ext;
      g.fillRect(0, 0, w, h);
      drawLogo(g, w / 2, h * 0.52, Math.min(w * 0.42, h * 1.6), GREEN);
      g.fillStyle = GREEN;
      g.textAlign = "center";
      g.font = `600 ${Math.round(h * 0.075)}px ${fonts.sans}`;
      g.fillText("PANADERÍA Y REPOSTERÍA ARTESANAL", w / 2, h * 0.88);
    });
    const top = canvasTexture(1024, (1024 * lidD) / lidW, (g, w, h) => {
      g.fillStyle = ext;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = GREEN;
      g.lineWidth = 3;
      g.strokeRect(w * 0.04, h * 0.06, w * 0.92, h * 0.88);
      drawLogo(g, w / 2, h * 0.36, w * 0.5, GREEN);
      g.fillStyle = GREEN;
      g.textAlign = "center";
      g.font = `600 ${Math.round(w * 0.026)}px ${fonts.sans}`;
      g.fillText("PANADERÍA Y REPOSTERÍA ARTESANAL", w / 2, h * 0.6);
      g.font = `600 ${Math.round(w * 0.05)}px ${fonts.sans}`;
      g.fillText("ALEGRÍA", w / 2, h * 0.76);
      g.font = `500 ${Math.round(w * 0.022)}px ${fonts.sans}`;
      g.fillText("EN CADA BOCADO ♡", w / 2, h * 0.85);
    });
    const inside = canvasTexture(1024, (1024 * lidD) / lidW, (g, w, h) => {
      g.fillStyle = CREAM;
      g.fillRect(0, 0, w, h);
      g.fillStyle = GREEN;
      g.textAlign = "center";
      const fs = Math.min(w * 0.075, h * 0.2);
      g.font = `${Math.round(fs)}px ${fonts.script}`;
      g.fillText("Dulces momentos,", w / 2, h * 0.45);
      g.fillText("mayor alegría ♡", w / 2, h * 0.45 + fs * 1.15);
    });
    return { front, top, inside };
  }, [ext, lidW, lidD, frontW, fonts]);

  useEffect(() => () => Object.values(tex).forEach((t) => t.dispose()), [tex]);
  return tex;
}

export function CardboardBox() {
  const size = useBuilder((s) => s.size);
  const color = useBuilder((s) => s.color);
  const closed = useBuilder((s) => s.closed);
  const fonts = useBrandFonts();

  const { cols, rows } = boxLayout(size);
  const { halfW: hw, halfD: hd } = boxDims(cols, rows);
  const ext = boxColor(color).hex;
  const LW = 2 * (hw + T) + 0.02;
  const LD = 2 * (hd + T) + 0.02;
  const tex = useTextures(ext, LW, LD, 2 * (hw + T), fonts);

  const lid = useRef<THREE.Group>(null);
  const angle = useRef(LID_OPEN);
  const reduce = useMemo(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );

  useFrame(() => {
    const target = closed ? 0 : LID_OPEN;
    angle.current += (target - angle.current) * (reduce ? 1 : 0.12);
    if (lid.current) lid.current.rotation.x = angle.current;
  });

  const outside = <meshStandardMaterial color={ext} roughness={0.85} />;

  // Box faces: 0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z. The face that looks into the box is cream.
  const wall = (key: string, w: number, d: number, pos: [number, number, number], inside: number) => (
    <mesh key={key} position={pos} castShadow receiveShadow>
      <boxGeometry args={[w, WALL_H, d]} />
      {[0, 1, 2, 3, 4, 5].map((i) =>
        i === inside ? (
          <meshStandardMaterial key={i} attach={`material-${i}`} color={CREAM} roughness={0.85} />
        ) : (
          <meshStandardMaterial key={i} attach={`material-${i}`} color={ext} roughness={0.85} />
        ),
      )}
    </mesh>
  );

  return (
    <group>
      {wall("front", 2 * (hw + T), T, [0, WALL_H / 2, hd + T / 2], 5)}
      {wall("back", 2 * (hw + T), T, [0, WALL_H / 2, -hd - T / 2], 4)}
      {wall("right", T, 2 * hd, [hw + T / 2, WALL_H / 2, 0], 1)}
      {wall("left", T, 2 * hd, [-hw - T / 2, WALL_H / 2, 0], 0)}

      <mesh position={[0, 0.015, 0]} receiveShadow>
        <boxGeometry args={[2 * hw, 0.03, 2 * hd]} />
        <meshStandardMaterial color={CREAM} roughness={0.9} />
      </mesh>

      <mesh position={[0, WALL_H / 2, hd + T + 0.002]}>
        <planeGeometry args={[2 * (hw + T), WALL_H]} />
        <meshStandardMaterial map={tex.front} roughness={0.85} />
      </mesh>

      {/* Lid hinged at the back top edge. */}
      <group ref={lid} position={[0, WALL_H, -hd - T]}>
        <mesh position={[0, T / 2, LD / 2]} castShadow>
          <boxGeometry args={[LW, T, LD]} />
          {outside}
        </mesh>
        <mesh position={[0, T - 0.06, LD + T / 2]} castShadow>
          <boxGeometry args={[LW, 0.12, T]} />
          {outside}
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position={[0, T + 0.002, LD / 2]}>
          <planeGeometry args={[LW, LD]} />
          <meshStandardMaterial map={tex.top} roughness={0.85} />
        </mesh>
        <mesh rotation-x={Math.PI / 2} position={[0, -0.002, LD / 2]}>
          <planeGeometry args={[LW, LD]} />
          <meshStandardMaterial map={tex.inside} roughness={0.9} />
        </mesh>
      </group>
    </group>
  );
}
