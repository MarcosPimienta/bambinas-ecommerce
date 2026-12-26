"use client";

import { useEffect, useRef, useState } from "react";
import { asset } from "@/lib/asset";

export function HeroVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const enabled = useRef(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = ref.current!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const sync = () => {
      if (visible && enabled.current) void video.play().catch(() => {});
      else video.pause();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const updateMotion = () => {
      enabled.current = !motion.matches;
      sync();
    };
    updateMotion();
    observer.observe(video);
    motion.addEventListener("change", updateMotion);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", updateMotion);
    };
  }, []);

  return (
    <>
      <video ref={ref} className="hero__video" muted loop playsInline preload="none"
        aria-hidden="true" poster={asset("/video/taller.jpg")} src={asset("/video/bambinas-taller.mp4")}
        onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <button type="button" className="hero__toggle"
        aria-label={playing ? "Pausar video" : "Reproducir video"}
        onClick={() => {
          const video = ref.current!;
          enabled.current = video.paused;
          if (video.paused) void video.play().catch(() => {});
          else video.pause();
        }}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="currentColor">
          <path d={playing ? "M4 3h4v14H4zM12 3h4v14h-4z" : "M5 2v16l13-8z"} />
        </svg>
      </button>
    </>
  );
}
