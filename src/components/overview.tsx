import { type PointerEvent, type ReactNode, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  activityCount,
  type Entry,
  type Goal,
  type Group,
  groupByType,
  groupByYear,
  topicsOf,
} from "../data";
import { cn } from "../lib/cn";
import { useMediaQuery, useWithParam } from "../lib/hooks";
import { site } from "../site";
import { DotChart, RampKey } from "./dot-chart";
import { SocialLinks } from "./header";
import { Icon } from "./icons";
import { Segmented } from "./segmented";

const TOPICS = 9;

interface Pick {
  kind: "year" | "type" | "topic";
  key: string;
}

const isPicked = ({ kind, key }: Pick, entry: Entry) => {
  if (kind === "year") return entry.full_date.startsWith(key);
  return kind === "type" ? entry.format?.name === key : entry.tags.includes(key);
};

const isSame = (a: Pick | null, b: Pick) => a?.kind === b.kind && a.key === b.key;

export function Overview({ goals }: { goals: Goal[] }) {
  const entries = useMemo(() => goals.flatMap((goal) => goal.activities), [goals]);
  const done = useMemo(() => entries.filter(({ status }) => status === "completed"), [entries]);
  const planned = entries.filter(({ status }) => status === "upcoming").length;
  const goalCount = goals.filter((goal) => goal.counts.completed > 0).length;
  const first = groupByYear(done)[0]?.key;
  if (!first) return null;

  return (
    <section aria-label="Overview" className="pt-8 sm:pt-14">
      <h1 className="max-w-[17ch] text-display text-muted sm:max-w-none">
        {site.owner} has completed <Fact>{activityCount(done.length)}</Fact> for{" "}
        <Fact>
          {goalCount} {goalCount === 1 ? "goal" : "goals"}
        </Fact>{" "}
        since <Fact>{first}</Fact>.
      </h1>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 sm:mt-8">
        <Link
          href="/record"
          className="inline-flex h-11 items-center gap-1.5 rounded-full bg-ink pr-4 pl-5 font-medium text-canvas transition-opacity hover:opacity-85"
        >
          View the CPD record
          <Icon name="chevronRight" strokeWidth={2.5} className="h-3.5 w-3.5" />
        </Link>
        {planned > 0 && (
          <Link
            href="/timeline?status=upcoming"
            className="text-muted underline decoration-line underline-offset-4 transition-colors hover:text-ink hover:decoration-ink"
          >
            {planned} more planned
          </Link>
        )}
        <span className="-ml-3 flex sm:hidden">
          <SocialLinks />
        </span>
      </div>
      <Field done={done} />
    </section>
  );
}

const Fact = ({ children }: { children: ReactNode }) => (
  <strong className="whitespace-nowrap font-semibold text-ink">{children}</strong>
);

function Field({ done }: { done: Entry[] }) {
  const [layout, setLayout] = useState<"columns" | "rows">("columns");
  const [selected, setSelected] = useState<Pick | null>(null);
  const [pointed, setPointed] = useState<Pick | null>(null);
  const [, navigate] = useLocation();
  const withParam = useWithParam();
  const isNarrow = useMediaQuery("(max-width: 639px)");
  const years = useMemo(() => groupByYear(done), [done]);
  const types = useMemo(() => groupByType(done), [done]);
  const topics = useMemo(() => topicsOf(done).slice(0, TOPICS), [done]);

  const shown = pointed ?? selected;
  const lit = useMemo(() => shown && ((entry: Entry) => isPicked(shown, entry)), [shown]);
  const kind = layout === "columns" ? "year" : "type";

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
          kind === "year"
            ? "flex-col items-center pt-2 leading-tight"
            : "items-center justify-between gap-2 pr-4 text-left text-sm",
          isOn ? "text-ink" : "text-muted hover:text-ink",
        )}
      >
        <span
          className={cn(
            "truncate underline-offset-4",
            isOn && "underline",
            kind === "year" && "text-xs max-[350px]:text-[10px] sm:text-sm",
          )}
        >
          {group.label}
        </span>
        <span className="font-semibold tabular-nums text-ink max-sm:text-sm">{count}</span>
      </button>
    );
  };

  return (
    <div className="mt-10 sm:mt-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Segmented
            label="Arrange the activities"
            options={[
              { label: "By year", active: kind === "year", select: () => arrange("columns") },
              { label: "By type", active: kind === "type", select: () => arrange("rows") },
            ]}
          />
          <p className="text-sm text-muted">One dot is one completed activity</p>
        </div>
        <RampKey />
      </div>
      <DotChart
        groups={kind === "year" ? years : types}
        layout={layout}
        height={isNarrow ? 260 : 300}
        label={label}
        lit={lit ?? undefined}
        scatter
        onOpen={(id) => navigate(withParam("activity", id), { state: { openedHere: true } })}
      />
      <div className="mt-6 flex flex-wrap items-center gap-2">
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
      <Selection done={done} pick={selected} />
    </div>
  );

  function arrange(next: "columns" | "rows") {
    setLayout(next);
    if (selected?.kind !== "topic") setSelected(null);
  }
}

function Selection({ done, pick }: { done: Entry[]; pick: Pick | null }) {
  const link =
    "font-medium text-ink underline decoration-edge underline-offset-4 hover:decoration-ink";
  return (
    <p aria-live="polite" className="mt-4 min-h-6 text-sm text-muted">
      {pick ? (
        <>
          <strong className="font-semibold text-ink">{pick.key}</strong>:{" "}
          {activityCount(done.filter((entry) => isPicked(pick, entry)).length)}.{" "}
          <Link
            href={`/timeline?${new URLSearchParams({ [pick.kind]: pick.key })}`}
            className={link}
          >
            Open in the timeline
          </Link>
          {pick.kind === "year" && (
            <>
              {" or "}
              <Link href={`/record/${pick.key}`} className={link}>
                open the {pick.key} record
              </Link>
            </>
          )}
        </>
      ) : (
        "Select a topic, a year or a type to highlight its activities."
      )}
    </p>
  );
}
