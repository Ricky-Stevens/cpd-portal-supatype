import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { cn } from "../lib/cn";

export interface Option {
  label: string;
  active: boolean;
  select: () => void;
  content?: ReactNode;
  count?: number | undefined;
}

export function Segmented({ label, options }: { label: string; options: Option[] }) {
  const root = useRef<HTMLFieldSetElement>(null);
  const [thumb, setThumb] = useState<{ left: number; width: number }>();

  useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    const measure = () => {
      const button = element.querySelector<HTMLElement>("[aria-pressed=true]");
      if (!button) return setThumb(undefined);
      const { offsetLeft: left, offsetWidth: width } = button;
      setThumb((old) => (old?.left === left && old.width === width ? old : { left, width }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  });

  return (
    <fieldset
      ref={root}
      className="relative flex w-fit rounded-full border border-line bg-surface p-[3px] print:hidden"
    >
      <legend className="sr-only">{label}</legend>
      {thumb && (
        <span
          aria-hidden="true"
          style={{ translate: `${thumb.left}px`, width: thumb.width }}
          className="thumb absolute top-[3px] left-0 h-8 rounded-full bg-ink"
        />
      )}
      {options.map(({ label: name, active, select, content, count }) => (
        <button
          key={name}
          type="button"
          onClick={select}
          aria-pressed={active}
          aria-label={content ? name : undefined}
          className={cn(
            "relative flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-sm font-medium transition-colors duration-200",
            active ? "text-canvas" : "text-muted hover:text-ink",
          )}
        >
          {content ?? name}
          {count !== undefined && <span className="font-normal tabular-nums">{count}</span>}
        </button>
      ))}
    </fieldset>
  );
}
