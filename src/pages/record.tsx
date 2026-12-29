import { lazy, type ReactNode, Suspense, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import { ActivityBlade } from "../components/activity-blade";
import { DotChart } from "../components/dot-chart";
import { LoadError, Spinner } from "../components/messages";
import { References } from "../components/references";
import {
  type Activity,
  groupByMonth,
  groupByMonthOf,
  groupByType,
  groupByYear,
  type Period,
  periodOf,
  periodStart,
  yearsOf,
} from "../data";
import { formatDate, formatRange, today } from "../lib/dates";
import { usePageMeta, useWithParam } from "../lib/hooks";
import { statusLabels } from "../lib/status";
import { stripMarkdown } from "../lib/strip-markdown";
import { useGoals, useRecord } from "../queries";
import { recordMeta, site } from "../site";
import { NotFoundPage } from "./not-found";

const Markdown = lazy(() =>
  import("../components/markdown").then((m) => ({ default: m.Markdown })),
);

const openedHere = { openedHere: true };

export function RecordPage({ period: value }: { period: string | undefined }) {
  const period = periodOf(value);
  return period ? <Record period={period} /> : <NotFoundPage />;
}

function Record({ period }: { period: Period }) {
  usePageMeta(recordMeta);
  const [fullNotes, setFullNotes] = useState(false);
  const { data, isPending, refetch } = useRecord(period);
  const done = useMemo(() => data?.filter((item) => item.status === "completed") ?? [], [data]);
  const planned = useMemo(() => data?.filter((item) => item.status !== "completed") ?? [], [data]);

  const now = today();
  const start = period === "all" ? done.at(-1)?.full_date : periodStart(period, now);
  const end = period === "recent" || period === "all" ? now : `${period}-12-31`;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5 pt-8 sm:pt-14 print:pt-0">
        <div>
          <h1 className="text-title">CPD record</h1>
          <p className="mt-2 text-muted">
            {[site.owner, formatRange(start, end)].filter(Boolean).join(", ")}
          </p>
          <p className="hidden text-muted print:block">
            Printed on {formatDate(now)} from {site.url}/record
          </p>
        </div>
        <Controls period={period} fullNotes={fullNotes} onFullNotes={setFullNotes} />
      </div>

      {data && <Summary period={period} done={done} now={now} />}
      {isPending && <Spinner />}
      {!isPending && !data && <LoadError onRetry={refetch} />}
      {data?.length === 0 && (
        <p className="mt-16 text-center text-muted">No activities in this period</p>
      )}
      {groupByMonth(done).map(({ key, label, items }) => (
        <Entries key={key} title={label} activities={items} fullNotes={fullNotes} />
      ))}
      {planned.length > 0 && (
        <Entries title="Planned, not completed" activities={planned} fullNotes={fullNotes} />
      )}
      {data && <ActivityBlade activities={[...done, ...planned]} loadMore={undefined} />}
    </>
  );
}

function Summary({ period, done, now }: { period: Period; done: Activity[]; now: string }) {
  const isAll = period === "all";
  const times = useMemo(
    () => (isAll ? groupByYear(done) : groupByMonthOf(done, period, now)),
    [done, isAll, period, now],
  );
  const types = useMemo(() => groupByType(done), [done]);
  const goals = new Set(done.map((item) => item.goal?.slug));
  return (
    <div className="mt-8 rounded-3xl border border-line bg-surface p-5 sm:p-8 print:rounded-none print:border-x-0 print:px-0">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-4 print:grid-cols-4">
        <Figure label="Activities completed" value={done.length} />
        <Figure label="Goals worked on" value={goals.size} />
        <Figure
          label="With learning notes"
          value={done.filter((item) => item.notes).length}
          of={done.length}
        />
        <Figure label="With a source link" value={done.filter(hasLink).length} of={done.length} />
      </dl>
      {done.length > 0 && (
        <div className="mt-8 grid gap-x-12 gap-y-8 border-t border-line pt-6 lg:grid-cols-[1.35fr_1fr] print:grid-cols-2">
          <ChartBlock title={isAll ? "By year" : "By month"}>
            <DotChart
              groups={times}
              layout="columns"
              height={220}
              label={({ label, short, items }) => (
                <span className="flex w-full flex-col items-center pt-2 text-xs leading-tight max-[350px]:text-[10px]">
                  <span aria-hidden="true" className="text-muted">
                    {short}
                  </span>
                  <span className="sr-only">{label}</span>
                  <span className="text-sm font-semibold tabular-nums">{items.length}</span>
                </span>
              )}
            />
          </ChartBlock>
          <ChartBlock title="By type">
            <DotChart
              groups={types}
              layout="rows"
              height={200}
              label={({ label, items }) => (
                <span className="flex w-full items-center justify-between gap-2 pr-3 text-sm print:gap-1 print:pr-1 print:text-xs">
                  <span className="truncate text-muted print:overflow-visible">{label}</span>
                  <span className="font-semibold tabular-nums">{items.length}</span>
                </span>
              )}
            />
          </ChartBlock>
        </div>
      )}
    </div>
  );
}

function ChartBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="min-w-0 print:break-inside-avoid">
      <h2 className="mb-4 text-sm text-muted">{title}</h2>
      {children}
    </section>
  );
}

const hasLink = ({ references }: Activity) => /https?:\/\//.test(references ?? "");

function Controls({
  period,
  fullNotes,
  onFullNotes,
}: {
  period: Period;
  fullNotes: boolean;
  onFullNotes: (value: boolean) => void;
}) {
  const [, navigate] = useLocation();
  const { data: goals } = useGoals();
  const years = yearsOf(goals?.flatMap((goal) => goal.activities) ?? []);
  if (typeof period === "number" && !years.includes(period)) years.push(period);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 print:hidden">
      <label className="flex h-10 cursor-pointer items-center gap-2 text-[15px]">
        <input
          type="checkbox"
          checked={fullNotes}
          onChange={(event) => onFullNotes(event.target.checked)}
          className="h-4 w-4 accent-ink"
        />
        Full notes
      </label>
      <select
        aria-label="Period"
        value={period}
        onChange={(event) =>
          navigate(event.target.value === "recent" ? "/record" : `/record/${event.target.value}`)
        }
        className="h-10 rounded-full border border-edge bg-surface px-4 text-[15px] font-medium text-ink hover:border-ink"
      >
        <option value="recent">Last 12 months</option>
        {years.map((year) => (
          <option key={year} value={year}>
            {year}
          </option>
        ))}
        <option value="all">All years</option>
      </select>
      <button
        type="button"
        onClick={() => print()}
        className="h-10 rounded-full bg-ink px-5 text-[15px] font-medium text-canvas transition-opacity hover:opacity-85"
      >
        Print or save as PDF
      </button>
    </div>
  );
}

function Figure({ label, value, of }: { label: string; value: number; of?: number }) {
  return (
    <div className="flex flex-col">
      <dt className="order-last mt-1 text-sm text-muted">{label}</dt>
      <dd>
        <span className="text-4xl font-semibold tracking-tight tabular-nums">{value}</span>
        {of !== undefined && (
          <>
            <span className="text-muted"> of {of}</span>
            <span aria-hidden="true" className="mt-2 mb-1 block h-1 rounded-full bg-line">
              <span
                className="block h-full rounded-full bg-ink [print-color-adjust:exact]"
                style={{ width: `${(value / (of || 1)) * 100}%` }}
              />
            </span>
          </>
        )}
      </dd>
    </div>
  );
}

function Entries({
  title,
  activities,
  fullNotes,
}: {
  title: string;
  activities: Activity[];
  fullNotes: boolean;
}) {
  return (
    <section className="mt-12">
      <h2 className="flex items-baseline gap-2 text-lg font-semibold tracking-tight print:break-after-avoid">
        {title}
        <span className="text-sm font-normal tracking-normal tabular-nums text-muted">
          {activities.length}
        </span>
      </h2>
      <ol className="mt-3 divide-y divide-line rounded-2xl border border-line bg-surface print:rounded-none print:border-x-0">
        {activities.map((activity) => (
          <RecordEntry key={activity.id} activity={activity} fullNotes={fullNotes} />
        ))}
      </ol>
    </section>
  );
}

function RecordEntry({ activity, fullNotes }: { activity: Activity; fullNotes: boolean }) {
  const { goal, notes, references, format, status } = activity;
  const withParam = useWithParam();
  return (
    <li className="grid gap-x-8 gap-y-1 px-5 py-5 sm:grid-cols-[6.5rem_1fr_8rem] sm:px-7 print:break-inside-avoid print:grid-cols-[5.5rem_1fr_7rem] print:px-0 print:py-3">
      <p className="text-sm leading-6 tabular-nums text-muted">{formatDate(activity.full_date)}</p>
      <div className="min-w-0">
        <Link
          href={withParam("activity", activity.id)}
          state={openedHere}
          aria-haspopup="dialog"
          className="inline-block font-medium leading-6 text-ink underline-offset-4 hover:underline"
        >
          {activity.title}
        </Link>
        {goal && (
          <p className="text-sm text-muted">
            Goal:{" "}
            <Link
              href={`/goal/${goal.slug}`}
              className="inline-block leading-6 underline-offset-4 hover:underline"
            >
              {goal.title}
            </Link>
          </p>
        )}
        {notes && !fullNotes && (
          <p className="mt-2 line-clamp-2 max-w-[75ch] text-[0.9375rem] leading-relaxed text-ink">
            {stripMarkdown(notes)}
          </p>
        )}
        {notes && fullNotes && (
          <div className="prose prose-sm prose-notes mt-2 max-w-[75ch]">
            <Suspense>
              <Markdown>{notes}</Markdown>
            </Suspense>
          </div>
        )}
        {references && (
          <p className="mt-2 whitespace-pre-line wrap-anywhere text-sm leading-6 text-muted">
            <References text={references} />
          </p>
        )}
      </div>
      <p className="text-sm leading-6 text-muted sm:text-right">
        {format?.name}
        {status === "in_progress" && ` (${statusLabels[status]})`}
      </p>
    </li>
  );
}
