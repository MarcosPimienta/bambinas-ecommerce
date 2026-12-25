"use client";

import { breadLineId, type BreadId } from "@/lib/breads";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { BoxSize, FlavorId } from "@/lib/catalog";

export interface CartBox {
  id: string;
  size: BoxSize;
  color: "verde";
  flavors: FlavorId[];
  qty: number;
}

export type CartItem = CartBox | { id: string; bread: BreadId; sliced?: boolean; qty: number };

interface CartState {
  items: CartItem[];
  addBread: (bread: BreadId, sliced: boolean) => void;
  addBox: (box: Omit<CartBox, "id" | "qty">) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      addBread: (bread, sliced) =>
        set(({ items }) => {
          const id = breadLineId(bread, sliced);
          return {
            items: items.some((item) => item.id === id)
              ? items.map((item) => item.id === id ? { ...item, qty: item.qty + 1 } : item)
              : [...items, { id, bread, sliced, qty: 1 }],
          };
        }),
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
    {
      name: "bambinas-cart",
      skipHydration: true,
      version: 3,
      migrate: (saved) => {
        const { items } = saved as Pick<CartState, "items">;
        return { items: items.map((item): CartItem =>
          "bread" in item ? item : { ...item, color: "verde" }
        ) };
      },
    },
  ),
);

export const cartCount = (items: CartItem[]) => items.reduce((n, it) => n + it.qty, 0);
