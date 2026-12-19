"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function StoreFrame({
  header,
  footer,
  children,
}: {
  header: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}) {
  const path = usePathname();
  if (path.split("/")[1] === "admin") return children;
  return (
    <>
      {header}
      {children}
      {footer}
    </>
  );
}
