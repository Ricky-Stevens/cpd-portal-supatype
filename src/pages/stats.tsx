import { useMemo, useState } from "react";
import { useLocation } from "wouter";
import { ActivityBlade } from "../components/activity-blade";
import { DotField } from "../components/dot-field";
import { LoadError, Spinner } from "../components/messages";
import { Report } from "../components/report";
import { Segmented } from "../components/segmented";
import { Select, yearChoices } from "../components/select";
import {
  activityCount,
  clampRange,
  type Goal,
  isInPeriod,
  isInRange,
  type Period,
  periodOf,
  type Range,
  rangeOf,
  topicsOf,
} from "../data";
import { today, yearsBefore } from "../lib/dates";
import { usePageMeta } from "../lib/hooks";
import { useGoals, useReport } from "../queries";
import { statsMeta } from "../site";
import { NotFoundPage } from "./not-found";

export function StatsPage({ period: value }: { period: string | undefined }) {
  const period = periodOf(value);
  return period ? <Stats period={period} /> : <NotFoundPage />;
}

function Stats({ period }: { period: Period }) {
  usePageMeta(statsMeta);
  const [, navigate] = useLocation();
  const { data: goals, isPending, refetch } = useGoals();
  const now = today();
  const completed = useMemo(
    () =>
      goals?.flatMap((goal) => goal.activities).filter((entry) => entry.status === "completed") ??
      [],
    [goals],
  );
  const done = useMemo(
    () => completed.filter((entry) => isInPeriod(entry, period, now)),
    [completed, period, now],
  );

  if (isPending) return <Spinner />;
  if (!goals) return <LoadError onRetry={refetch} />;

  const active = new Set(done.map(({ id }) => id));
  const goalCount = goals.filter((goal) => goal.activities.some(({ id }) => active.has(id))).length;

  return (
    <>
      <div className="print:hidden">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5 pt-8 sm:pt-14">
          <h1 className="text-title">Stats</h1>
          <Select
            label="Period"
            icon="calendar"
            placeholder="All years"
            value={period === "all" ? undefined : String(period)}
            choices={[
              { value: undefined, label: "All years", count: completed.length },
              {
                value: "recent",
                label: "Last 12 months",
                count: completed.filter((entry) => isInPeriod(entry, "recent", now)).length,
              },
              ...yearChoices(completed),
            ]}
            onChange={(next) => navigate(next ? `/stats/${next}` : "/stats")}
          />
        </div>
        <dl className="mt-10 mb-12 grid grid-cols-3 gap-6">
          <Figure label="Activities" value={done.length} />
          <Figure label="Goals" value={goalCount} />
          <Figure label="Topics" value={topicsOf(done).length} />
        </dl>
        {done.length > 0 && <DotField key={period} done={done} period={period} />}
      </div>
      <ReportPanel key={`report-${period}`} period={period} goals={goals} />
      <ActivityBlade activities={[]} loadMore={undefined} />
    </>
  );
}

function Figure({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col">
      <dt className="order-last mt-1 text-muted">{label}</dt>
      <dd className="text-display tabular-nums">{value}</dd>
    </div>
  );
}

function ReportPanel({ period, goals }: { period: Period; goals: Goal[] }) {
  const { data, isPending, refetch } = useReport();
  const now = today();
  const first = `${data?.at(-1)?.full_date.slice(0, 4) ?? now.slice(0, 4)}-01-01`;
  const [picked, setPicked] = useState<Range>();
  const [isOpen, setIsOpen] = useState(false);
  const [fullNotes, setFullNotes] = useState(false);
  const shown = picked ?? rangeOf(period === "all" ? "recent" : period, first, now);
  const { from, to } = clampRange(shown, first, now);
  const range = useMemo(() => ({ from, to }), [from, to]);

  if (isPending) return <Spinner />;
  if (!data) return <LoadError onRetry={refetch} />;

  const inRange = data.filter((entry) => isInRange(entry, range, now));
  const done = inRange.filter(({ status }) => status === "completed");
  const goalCount = new Set(done.map(({ goal }) => goal?.slug)).size;
  const lastYears = (years: number) =>
    clampRange({ from: yearsBefore(now, years), to: now }, first, now);
  const presets: [label: string, short: string, range: Range][] = [
    ["This year", "This year", rangeOf(Number(now.slice(0, 4)), first, now)],
    ["Last 12 months", "12 months", lastYears(1)],
    ["Last 2 years", "2 years", lastYears(2)],
    ["Last 3 years", "3 years", lastYears(3)],
    ["All years", "All", rangeOf("all", first, now)],
  ];
  const isSame = (a: Range, b: Range) => a.from === b.from && a.to === b.to;
  const distinct = presets.filter(
    ([, , preset], index) => presets.findIndex(([, , other]) => isSame(other, preset)) === index,
  );

  return (
    <section className="mt-4 print:mt-0">
      <div className="rounded-3xl border border-line bg-surface p-6 sm:p-8 print:hidden">
        <h2 className="text-lg font-semibold tracking-tight">CPD report</h2>
        <p className="mt-1 max-w-[60ch] text-muted">
          A document to print or share: a cover, an overview, and each goal with its activities,
          learning and sources.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-4">
          <div className="-m-1 max-w-[calc(100%+0.5rem)] overflow-x-auto p-1">
            <Segmented
              label="Report period"
              options={distinct.map(([label, short, preset]) => ({
                label,
                active: isSame(preset, range),
                select: () => setPicked(preset),
                content: (
                  <>
                    <span className="sm:hidden">{short}</span>
                    <span className="max-sm:hidden">{label}</span>
                  </>
                ),
              }))}
            />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3 text-sm">
            <DateField
              label="From"
              value={shown.from}
              onChange={(from) => setPicked({ ...shown, from })}
            />
            <DateField label="To" value={shown.to} onChange={(to) => setPicked({ ...shown, to })} />
          </div>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-10 gap-y-4 border-t border-line pt-6">
          <p aria-live="polite" className="font-medium">
            {inRange.length > 0
              ? `${activityCount(done.length)} completed for ${goalCount} ${goalCount === 1 ? "goal" : "goals"}`
              : "No activities between these dates"}
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <label className="flex h-10 cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={fullNotes}
                onChange={(event) => setFullNotes(event.target.checked)}
                className="switch"
              />
              Full notes
            </label>
            <button
              type="button"
              aria-expanded={isOpen}
              disabled={inRange.length === 0}
              onClick={() => setIsOpen(!isOpen)}
              className="h-10 rounded-full border border-edge px-5 font-medium transition-colors hover:border-ink disabled:opacity-40"
            >
              {isOpen ? "Hide the report" : "Show the report"}
            </button>
            <button
              type="button"
              disabled={inRange.length === 0}
              onClick={() => print()}
              className="h-10 rounded-full bg-ink px-5 font-medium text-canvas transition-opacity hover:opacity-85 disabled:opacity-40"
            >
              Print or save as PDF
            </button>
          </div>
        </div>
      </div>
      {inRange.length > 0 && (
        <div className={isOpen ? "mt-6 print:mt-0" : "hidden print:block"}>
          <Report range={range} activities={data} goals={goals} fullNotes={fullNotes} />
        </div>
      )}
    </section>
  );
}

function DateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex items-center gap-2.5 text-muted">
      <span className="max-sm:w-9">{label}</span>
      <input
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 rounded-full border border-line bg-surface px-3.5 font-medium tabular-nums text-ink transition-colors hover:border-edge"
      />
    </label>
  );
}
