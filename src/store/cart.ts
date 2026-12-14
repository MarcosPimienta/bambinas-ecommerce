"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { BoxColor, BoxSize, FlavorId } from "@/lib/catalog";

export interface CartBox {
  id: string;
  size: BoxSize;
  color: BoxColor;
  flavors: FlavorId[];
  qty: number;
}

interface CartState {
  items: CartBox[];
  addBox: (box: Omit<CartBox, "id" | "qty">) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      addBox: (box) =>
        set((s) => ({
          items: [...s.items, { ...box, id: crypto.randomUUID(), qty: 1 }],
        })),
      setQty: (id, qty) =>
        set((s) => ({
          items: s.items.map((it) => (it.id === id ? { ...it, qty: Math.max(1, qty) } : it)),
        })),
      remove: (id) => set((s) => ({ items: s.items.filter((it) => it.id !== id) })),
      clear: () => set({ items: [] }),
    }),
    { name: "bambinas-cart", skipHydration: true },
  ),
);

export const cartCount = (items: CartBox[]) => items.reduce((n, it) => n + it.qty, 0);
