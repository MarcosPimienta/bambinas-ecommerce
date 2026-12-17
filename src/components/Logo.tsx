import Image from "next/image";
import { asset } from "@/lib/asset";

export function Logo({ className, inverse = false }: { className?: string; inverse?: boolean }) {
  const ink = inverse ? "crema-masa" : "verde-bosque";
  return (
    <Image
      className={className}
      src={asset(`/img/marca-v2/bambinas2-logo-principal-${ink}.svg`)}
      alt="Bambinas. Tradición que amasa"
      width={258}
      height={45}
      loading={inverse ? "lazy" : "eager"}
      unoptimized
    />
  );
}
