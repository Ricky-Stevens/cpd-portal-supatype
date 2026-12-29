import type { MouseEvent, ReactNode } from "react";
import { cn } from "../lib/cn";

function trackPointer({ currentTarget, clientX, clientY }: MouseEvent<HTMLDivElement>) {
  const { left, top } = currentTarget.getBoundingClientRect();
  currentTarget.style.setProperty("--x", `${clientX - left}px`);
  currentTarget.style.setProperty("--y", `${clientY - top}px`);
}

export function SpotlightCard({
  color,
  className,
  children,
}: {
  color: string;
  className: string;
  children: ReactNode;
}) {
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the pointer only moves a decorative light
    <div
      onMouseMove={trackPointer}
      className={cn("group/spotlight relative overflow-hidden", className)}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 ease-in-out group-hover/spotlight:opacity-60"
        style={{
          background: `radial-gradient(circle at var(--x, 0) var(--y, 0), ${color}, transparent 80%)`,
        }}
      />
      {children}
    </div>
  );
}
