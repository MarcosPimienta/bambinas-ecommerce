import { LOGO_PATHS, LOGO_VIEWBOX } from "@/lib/logo";

export function Logo({ className, title = "Bambinas" }: { className?: string; title?: string }) {
  return (
    <svg
      className={className}
      viewBox={`0 0 ${LOGO_VIEWBOX.w} ${LOGO_VIEWBOX.h}`}
      role="img"
      aria-label={title}
    >
      {LOGO_PATHS.map((d, i) => (
        <path key={i} d={d} fill="currentColor" />
      ))}
    </svg>
  );
}
