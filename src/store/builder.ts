"use client";

import { create } from "zustand";
import { FLAVORS, type StickerColor, type BoxSize, type FlavorId } from "@/lib/catalog";

export type Slot = FlavorId | null;

interface BuilderState {
  size: BoxSize;
  color: StickerColor;
  slots: Slot[];
  closed: boolean;
  /** Flavor shown in the description note. */
  focused: FlavorId | null;
  setSize: (size: BoxSize) => void;
  setSticker: (color: StickerColor) => void;
  add: (id: FlavorId) => void;
  removeAt: (index: number) => void;
  removeOne: (id: FlavorId) => void;
  fillMixed: () => void;
  clear: () => void;
  setClosed: (closed: boolean) => void;
  reset: () => void;
}

const empty = (n: number): Slot[] => Array.from({ length: n }, () => null);

export const useBuilder = create<BuilderState>((set, get) => ({
  size: 6,
  color: "rosa",
  slots: empty(6),
  closed: false,
  focused: null,
  setSize: (size) => {
    const kept = get().slots.filter(Boolean).slice(0, size);
    set({ size, slots: empty(size).map((_, i) => kept[i] ?? null) });
  },
  setSticker: (color) => set({ color, closed: true }),
  add: (id) => {
    const slots = [...get().slots];
    const i = slots.indexOf(null);
    if (i < 0) return;
    slots[i] = id;
    set({ slots, closed: false, focused: id });
  },
  removeAt: (index) => {
    const slots = [...get().slots];
    slots[index] = null;
    set({ slots });
  },
  removeOne: (id) => {
    const slots = [...get().slots];
    const i = slots.lastIndexOf(id);
    if (i < 0) return;
    slots[i] = null;
    set({ slots });
  },
  fillMixed: () =>
    set((s) => {
      // Sample unused flavors so even the last catalog entry can appear in a smaller box.
      const available = FLAVORS.filter((f) => !s.slots.includes(f.id));
      const slots = s.slots.map((slot) => {
        if (slot) return slot;
        const index = Math.floor(Math.random() * available.length);
        return available.splice(index, 1)[0].id;
      });
      return { slots, closed: false };
    }),
  clear: () => set((s) => ({ slots: empty(s.size) })),
  setClosed: (closed) => set({ closed }),
  reset: () => set((s) => ({ slots: empty(s.size), closed: false, focused: null })),
}));
