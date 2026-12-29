import type { CSSProperties } from "react";
import type { Activity, ActivityStatus, GoalStatus } from "../data";
import { cn } from "../lib/cn";
import { statusLabels, tones } from "../lib/status";

const badge = "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium";
const corner =
  "absolute -top-px -right-px z-10 inline-flex items-center rounded-bl-lg rounded-tr-xl border px-3.5 py-1 text-xs font-medium";

export function StatusBadge({
  status,
  inCorner = false,
}: {
  status: GoalStatus | ActivityStatus;
  inCorner?: boolean;
}) {
  return (
    <span className={cn(inCorner ? corner : badge, tones[status].badge)}>
      {statusLabels[status]}
    </span>
  );
}

export function FormatBadge({ format }: { format: Activity["format"] }) {
  if (!format) return null;
  // CSSProperties has no type for a CSS custom property.
  const style = { "--format": format.color } as CSSProperties;
  return (
    <span className={cn(badge, "format-badge")} style={style}>
      {format.name}
    </span>
  );
}

const pill = "rounded-full bg-yellow-50 py-0.5 font-medium ring-1 ring-yellow-200";

export function Tags({
  tags,
  size,
  max = tags.length,
}: {
  tags: string[];
  size: string;
  max?: number;
}) {
  return (
    <>
      {tags.slice(0, max).map((tag) => (
        <span key={tag} className={cn(pill, "text-yellow-700", size)}>
          {tag}
        </span>
      ))}
      {tags.length > max && (
        <span className={cn(pill, "px-1.5 text-[10px] text-yellow-600")}>+{tags.length - max}</span>
      )}
    </>
  );
}
