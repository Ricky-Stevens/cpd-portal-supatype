import type { ReactNode } from "react";
import { cn } from "../lib/cn";

export interface Option {
  label: string;
  active: boolean;
  select: () => void;
  content?: ReactNode;
  count?: number | undefined;
}

export function Segmented({ label, options }: { label: string; options: Option[] }) {
  return (
    <fieldset className="flex w-fit rounded-full border border-line bg-surface p-1 print:hidden">
      <legend className="sr-only">{label}</legend>
      {options.map(({ label: name, active, select, content, count }) => (
        <button
          key={name}
          type="button"
          onClick={select}
          aria-pressed={active}
          aria-label={content ? name : undefined}
          className={cn(
            "flex h-8 items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors",
            active ? "bg-ink text-canvas" : "text-muted hover:text-ink",
          )}
        >
          {content ?? name}
          {count !== undefined && <span className="font-normal tabular-nums">{count}</span>}
        </button>
      ))}
    </fieldset>
  );
}
