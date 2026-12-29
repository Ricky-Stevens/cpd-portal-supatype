import { type PointerEvent, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  activityCount,
  type Entry,
  type Group,
  groupByMonthOf,
  groupByType,
  groupByYear,
  type Period,
  topicsOf,
} from "../data";
import { cn } from "../lib/cn";
import { formatMonth, today } from "../lib/dates";
import { useMediaQuery, useWithParam } from "../lib/hooks";
import { DotChart, RampKey } from "./dot-chart";
import { Segmented } from "./segmented";

const TOPICS = 9;

interface Pick {
  kind: "time" | "type" | "topic";
  key: string;
}

const isPicked = ({ kind, key }: Pick, entry: Entry) => {
  if (kind === "time") return entry.full_date.startsWith(key);
  return kind === "type" ? entry.format?.name === key : entry.tags.includes(key);
};

const isSame = (a: Pick | null, b: Pick) => a?.kind === b.kind && a.key === b.key;

export function DotField({ done, period }: { done: Entry[]; period: Period }) {
  const [kind, setKind] = useState<"time" | "type">("time");
  const [selected, setSelected] = useState<Pick | null>(null);
  const [pointed, setPointed] = useState<Pick | null>(null);
  const [, navigate] = useLocation();
  const withParam = useWithParam();
  const isNarrow = useMediaQuery("(max-width: 639px)");
  const isAll = period === "all";
  const times = useMemo(
    () => (isAll ? groupByYear(done) : groupByMonthOf(done, period, today())),
    [done, isAll, period],
  );
  const types = useMemo(() => groupByType(done), [done]);
  const topics = useMemo(() => topicsOf(done).slice(0, TOPICS), [done]);

  const shown = pointed ?? selected;
  const lit = useMemo(() => shown && ((entry: Entry) => isPicked(shown, entry)), [shown]);
  const layout = kind === "type" || (isNarrow && !isAll) ? "rows" : "columns";

  const bind = (pick: Pick) => ({
    type: "button" as const,
    "aria-pressed": isSame(selected, pick),
    onClick: () => setSelected(isSame(selected, pick) ? null : pick),
    onPointerEnter: (event: PointerEvent) => event.pointerType !== "touch" && setPointed(pick),
    onPointerLeave: () => setPointed(null),
  });

  const label = (group: Group<Entry>) => {
    const pick = { kind, key: group.key } as const;
    const count =
      lit && shown?.kind === "topic" ? group.items.filter(lit).length : group.items.length;
    const isOn = isSame(shown, pick);
    return (
      <button
        {...bind(pick)}
        className={cn(
          "flex w-full rounded-lg transition-colors",
          layout === "columns"
            ? "flex-col items-center pt-2 leading-tight"
            : "items-center justify-between gap-2 pr-4 text-left text-sm",
          isOn ? "text-ink" : "text-muted hover:text-ink",
        )}
      >
        <span className="sr-only">{group.label}</span>
        <span
          aria-hidden="true"
          className={cn(
            "truncate underline-offset-4",
            isOn && "underline",
            layout === "columns" &&
              "text-[11px] tracking-tight max-[350px]:text-[10px] sm:text-sm sm:tracking-normal",
          )}
        >
          {layout === "columns" ? group.short : group.label}
        </span>
        <span className="font-semibold tabular-nums text-ink max-sm:text-sm">{count}</span>
      </button>
    );
  };

  return (
    <section
      aria-label="Activities as dots"
      className="rounded-3xl border border-line bg-surface p-4 sm:p-8 print:border-0 print:p-0"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Segmented
            label="Arrange the activities"
            options={[
              {
                label: isAll ? "By year" : "By month",
                active: kind === "time",
                select: () => arrange("time"),
              },
              { label: "By type", active: kind === "type", select: () => arrange("type") },
            ]}
          />
          <p className="text-sm text-muted">One dot is one completed activity</p>
        </div>
        {isAll && <RampKey />}
      </div>
      <DotChart
        groups={kind === "time" ? times : types}
        layout={layout}
        height={isNarrow ? 260 : 300}
        label={label}
        lit={lit ?? undefined}
        scatter
        onOpen={(id) => navigate(withParam("activity", id), { state: { openedHere: true } })}
      />
      <div className="mt-6 flex flex-wrap items-center gap-2 print:hidden">
        <h2 className="mr-2 text-sm text-muted">Topics</h2>
        {topics.map(([topic, count]) => {
          const pick = { kind: "topic", key: topic } as const;
          return (
            <button
              key={topic}
              {...bind(pick)}
              className={cn(
                "flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors",
                isSame(selected, pick)
                  ? "border-ink bg-ink text-canvas"
                  : "border-line bg-surface text-ink hover:border-ink",
              )}
            >
              {topic}
              <span className="tabular-nums opacity-65">{count}</span>
            </button>
          );
        })}
      </div>
      <Selection done={done} pick={selected} period={period} />
    </section>
  );

  function arrange(next: "time" | "type") {
    setKind(next);
    if (selected?.kind !== "topic") setSelected(null);
  }
}

function Selection({ done, pick, period }: { done: Entry[]; pick: Pick | null; period: Period }) {
  if (!pick) {
    return (
      <p aria-live="polite" className="mt-4 min-h-6 text-sm text-muted print:hidden">
        Select a topic, a date or a type to highlight its activities.{" "}
        <span className="hidden pointer-fine:inline">Select a dot to open it.</span>
      </p>
    );
  }
  const year = pick.kind === "time" ? pick.key.slice(0, 4) : period;
  const params = new URLSearchParams(pick.kind === "time" ? {} : { [pick.kind]: pick.key });
  if (year !== "all" && year !== "recent") params.set("year", String(year));
  const scope = params.get("year") ?? (year === "recent" ? "all years" : "");
  return (
    <p aria-live="polite" className="mt-4 min-h-6 text-sm text-muted">
      <strong className="font-semibold text-ink">
        {pick.key.length === 7 && pick.kind === "time" ? formatMonth(pick.key) : pick.key}
      </strong>
      : {activityCount(done.filter((entry) => isPicked(pick, entry)).length)}.{" "}
      <Link
        href={`/timeline?${params}`}
        className="font-medium text-ink underline decoration-edge underline-offset-4 hover:decoration-ink print:hidden"
      >
        {["Open", scope, "in the timeline"].filter(Boolean).join(" ")}
      </Link>
    </p>
  );
}
