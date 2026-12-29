import { memo, type PointerEvent, type ReactNode, useEffect, useMemo, useState } from "react";
import type { Entry, Group } from "../data";
import { cn } from "../lib/cn";
import { formatDate } from "../lib/dates";
import { layoutColumns, layoutRows, nearest, type Point } from "../lib/dot-layout";
import { useWidth } from "../lib/hooks";
import { rampColor, recency } from "../lib/ramp";

type ChartEntry = Pick<Entry, "id" | "title" | "full_date" | "format">;

interface DotChartProps<T extends ChartEntry> {
  groups: Group<T>[];
  layout: "columns" | "rows";
  height: number;
  label: (group: Group<T>) => ReactNode;
  lit?: ((entry: T) => boolean) | undefined;
  scatter?: boolean;
  onOpen?: (id: string) => void;
}

const byDate = (a: ChartEntry, b: ChartEntry) =>
  a.full_date.localeCompare(b.full_date) || a.id.localeCompare(b.id);

const percent = (value: number, total: number) => `${(value / total) * 100}%`;

export function DotChart<T extends ChartEntry>({
  groups,
  layout,
  height,
  label,
  lit,
  scatter = false,
  onOpen,
}: DotChartProps<T>) {
  const [ref, width] = useWidth();
  const [near, setNear] = useState(-1);
  const chart = useMemo(() => {
    const sizes = groups.map((group) => group.items.length);
    const labelWidth = width < 480 ? 152 : 184;
    const placed =
      layout === "columns"
        ? layoutColumns(sizes, width, height)
        : layoutRows(sizes, width, height, labelWidth);
    const points = new Map<string, Point>();
    groups.forEach((group, index) => {
      [...group.items].sort(byDate).forEach((item, dot) => {
        const point = placed.dots[index]?.[dot];
        if (point) points.set(item.id, point);
      });
    });
    const entries = groups.flatMap((group) => group.items).sort(byDate);
    return { ...placed, entries, points };
  }, [groups, layout, width, height]);

  const track = (event: PointerEvent<SVGSVGElement>) => {
    if (event.pointerType === "touch") return;
    const { left, top } = event.currentTarget.getBoundingClientRect();
    const pointer = { x: event.clientX - left, y: event.clientY - top };
    const places = chart.entries.map(({ id }) => chart.points.get(id) ?? { x: -99, y: -99 });
    setNear(nearest(places, pointer, 14));
  };
  const entry = chart.entries[near];
  const point = entry && chart.points.get(entry.id);

  return (
    <div ref={ref} className="relative" style={{ minHeight: width ? undefined : height }}>
      {width > 0 && (
        <>
          <svg
            aria-hidden="true"
            viewBox={`0 0 ${width} ${chart.height}`}
            className={cn("block h-auto w-full overflow-visible", point && "cursor-pointer")}
            onPointerMove={onOpen && track}
            onPointerLeave={() => setNear(-1)}
            onClick={() => entry && onOpen?.(entry.id)}
          >
            <Dots
              entries={chart.entries}
              points={chart.points}
              radius={chart.radius}
              lit={lit as ((entry: ChartEntry) => boolean) | undefined}
              scatter={scatter}
              width={width}
              height={chart.height}
            />
            {point && (
              <circle
                cx={point.x}
                cy={point.y}
                r={chart.radius + 3}
                fill="none"
                strokeWidth={2}
                className="pointer-events-none stroke-ink"
              />
            )}
          </svg>
          <ul key={layout} className="fade-in pointer-events-none absolute inset-0">
            {groups.map((group, index) => {
              const box = chart.labels[index];
              return (
                box && (
                  <li
                    key={group.key}
                    className="pointer-events-auto absolute flex"
                    style={{
                      left: percent(box.x, width),
                      top: percent(box.y, chart.height),
                      width: percent(box.width, width),
                      height: percent(box.height, chart.height),
                    }}
                  >
                    {label(group)}
                  </li>
                )
              );
            })}
          </ul>
          {entry && point && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute z-20 w-max max-w-72 rounded-xl bg-ink px-3.5 py-2.5 text-canvas shadow-xl"
              style={{
                left: point.x,
                top: point.y - chart.radius - 10,
                transform: `translate(-${percent(point.x, width)}, -100%)`,
              }}
            >
              <p className="text-sm font-medium leading-snug">{entry.title}</p>
              <p className="mt-1 text-xs opacity-75">
                {[formatDate(entry.full_date), entry.format?.name].filter(Boolean).join(", ")}
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

let hasGathered = false;

interface DotsProps {
  entries: ChartEntry[];
  points: Map<string, Point>;
  radius: number;
  lit: ((entry: ChartEntry) => boolean) | undefined;
  scatter: boolean;
  width: number;
  height: number;
}

const Dots = memo(function Dots(props: DotsProps) {
  const { entries, points, radius, lit, scatter, width, height } = props;
  const [isLoose, setIsLoose] = useState(scatter && !hasGathered);

  useEffect(() => {
    if (!isLoose) return;
    hasGathered = true;
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setIsLoose(false)));
    return () => cancelAnimationFrame(frame);
  }, [isLoose]);

  return entries.map((entry, index) => {
    const point = points.get(entry.id) ?? { x: 0, y: 0 };
    const x = isLoose ? ((index * 0.618034) % 1) * width : point.x;
    const y = isLoose ? ((index * 0.754878) % 1) * height * 1.6 - height * 0.6 : point.y;
    const isDim = lit && !lit(entry);
    const size = isDim ? radius * 0.6 : radius;
    return (
      <circle
        key={entry.id}
        r={1}
        className="dot"
        style={{
          transform: `translate(${x}px, ${y}px) scale(${isLoose ? radius * 0.5 : size})`,
          opacity: isLoose ? 0 : isDim ? 0.22 : 1,
          fill: rampColor(recency(entry.full_date)),
          transitionDelay: lit ? "0s" : `${(index / entries.length) * 0.22}s, 0s`,
        }}
      />
    );
  });
});

export function DotStrip({ entries }: { entries: Pick<Entry, "id" | "status" | "full_date">[] }) {
  return (
    <span aria-hidden="true" className="flex flex-wrap gap-[3px]">
      {entries.map(({ id, status, full_date }) => (
        <span
          key={id}
          className={cn(
            "h-2 w-2 rounded-full [print-color-adjust:exact]",
            status !== "completed" && "border-[1.5px] border-edge",
          )}
          style={status === "completed" ? { background: rampColor(recency(full_date)) } : undefined}
        />
      ))}
    </span>
  );
}

export function RampKey() {
  return (
    <p className="flex items-center gap-2 text-sm text-muted">
      Older
      <span aria-hidden="true" className="ramp-bar h-2 w-20 rounded-full" />
      Newer
    </p>
  );
}
