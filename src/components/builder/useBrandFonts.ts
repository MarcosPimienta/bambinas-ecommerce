"use client";

import { useEffect, useState } from "react";

export interface BrandFonts {
  script: string;
  sans: string;
  ready: boolean;
}

/**
 * next/font gives the brand fonts generated family names. Canvas textures need
 * the real names, and must wait until the fonts have loaded before drawing.
 */
export function useBrandFonts(): BrandFonts {
  const [fonts, setFonts] = useState<BrandFonts>({ script: "cursive", sans: "sans-serif", ready: false });

  useEffect(() => {
    const css = getComputedStyle(document.documentElement);
    const script = css.getPropertyValue("--font-script").trim() || "cursive";
    const sans = css.getPropertyValue("--font-sans").trim() || "sans-serif";
    let alive = true;
    Promise.all([document.fonts.load(`80px ${script}`), document.fonts.load(`600 40px ${sans}`)])
      .catch(() => undefined)
      .then(() => alive && setFonts({ script, sans, ready: true }));
    return () => {
      alive = false;
    };
  }, []);

  return fonts;
}
