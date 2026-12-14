"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useCart } from "./cart";

const subscribe = (cb: () => void) => useCart.persist.onFinishHydration(cb);
const getSnapshot = () => useCart.persist.hasHydrated();
const getServerSnapshot = () => false;

/** Loads the saved cart from localStorage after mount and reports when it is ready. */
export function useCartHydrated(): boolean {
  useEffect(() => {
    if (!useCart.persist.hasHydrated()) void useCart.persist.rehydrate();
  }, []);
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
