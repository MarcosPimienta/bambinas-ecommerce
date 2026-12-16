"use client";

import { useEffect, useRef } from "react";

// The canvas covers the top-left 34% of the photograph in both dimensions.
// Its coordinates follow the hearth, independently of the WebGL render loop.
function drawFire(ctx: CanvasRenderingContext2D, t: number) {
  const { sin, cos } = Math;
  ctx.clearRect(0, 0, 492, 369);
  const flicker = 0.72 + 0.13 * sin(t * 6) + 0.09 * cos(t * 13) + 0.06 * sin(t * 19);
  const glow = ctx.createRadialGradient(175, 232, 12, 175, 232, 169);
  glow.addColorStop(0, "rgba(255,113,15,0.53)");
  glow.addColorStop(0.56, "rgba(255,77,5,0.15)");
  glow.addColorStop(1, "rgba(255,60,0,0)");
  ctx.globalAlpha = flicker;
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 492, 369);

  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 12; i++) {
    const phase = t * (0.85 + i * 0.047) + i * 3.71;
    const life = phase % 1;
    const x = 110 + i * 9;
    const y = 255 - 0.31 * (x - 110);
    const heat = 1 - Math.abs(7 - i) / 10;
    const h = (50 + 44 * heat) * (0.33 + life) * heat;
    const w = 6 + 7 * (1 - life);
    const bend = 11 * sin(4 * t + i) + 6 * cos(9 * t + i * 0.3);
    const fire = ctx.createLinearGradient(x, y, x, y - h);
    fire.addColorStop(0, "#ffad32");
    fire.addColorStop(0.44, "#ff6309");
    fire.addColorStop(1, "rgba(244,52,0,0)");
    ctx.globalAlpha = 0.53 * sin(Math.PI * life);
    ctx.fillStyle = fire;
    ctx.beginPath();
    ctx.moveTo(x - w, y);
    ctx.bezierCurveTo(x - w + bend, y - h * 0.4, x - bend, y - h * 0.6, x + bend, y - h);
    ctx.bezierCurveTo(x - bend * 0.3, y - h * 0.5, x + w + bend, y - h * 0.3, x + w, y);
    ctx.fill();
  }

  ctx.fillStyle = "#ffc361";
  for (let i = 0; i < 7; i++) {
    const life = (t * (0.32 + i * 0.05) + i * 0.618) % 1;
    ctx.globalAlpha = sin(Math.PI * life) ** 3 * 0.8;
    ctx.beginPath();
    ctx.arc(112 + i * 19 + 9 * sin(t * 4 + i), 246 - life * 135, 1.6 - life, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = "source-over";
}

export function OvenFire() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;
    let visible = false;
    const sync = () => {
      window.clearInterval(timer);
      if (visible && !reduced.matches && !document.hidden) {
        timer = window.setInterval(() => drawFire(ctx, performance.now() / 1000), 1000 / 24);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(canvas);
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearInterval(timer);
      observer.disconnect();
      reduced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  return <canvas ref={ref} width={492} height={369} />;
}
