import { lazy, type ReactNode, Suspense, useEffect, useMemo } from "react";
import {
  type Activity,
  activityCount,
  type Goal,
  type Group,
  groupByTime,
  groupByType,
  isInRange,
  type Range,
  rangeLabel,
  topicsOf,
} from "../data";
import { cn } from "../lib/cn";
import { formatDate, formatSpan, today } from "../lib/dates";
import { rampColor } from "../lib/ramp";
import { statusLabels } from "../lib/status";
import { shorten, summary } from "../lib/strip-markdown";
import { site } from "../site";
import { References } from "./references";

const Markdown = lazy(() => import("./markdown").then((m) => ({ default: m.Markdown })));

const TITLE = "Continuing professional development";
const TOPICS = 6;
const SMALLEST_DISC = 90;
const FEW = 10;
const GOLDEN_TURN = (3 - Math.sqrt(5)) / 2;
const SPREAD_TURN = 0.12;

const hasLink = ({ references }: Activity) => /https?:\/\//.test(references ?? "");
const isDone = ({ status }: Activity) => status === "completed";

interface Part {
  goal: Goal;
  done: Activity[];
  planned: Activity[];
}

type Colors = Map<string, string>;

function usePrintTitle(title: string) {
  useEffect(() => {
    let pageTitle = "";
    const start = () => {
      pageTitle = document.title;
      document.title = title;
    };
    const end = () => {
      document.title = pageTitle;
    };
    addEventListener("beforeprint", start);
    addEventListener("afterprint", end);
    return () => {
      removeEventListener("beforeprint", start);
      removeEventListener("afterprint", end);
    };
  }, [title]);
}

export function Report({
  range,
  activities,
  goals,
  fullNotes,
}: {
  range: Range;
  activities: Activity[];
  goals: Goal[];
  fullNotes: boolean;
}) {
  const now = today();
  const label = rangeLabel(range, now);
  const title = `${site.owner} - CPD report - ${label}`;
  usePrintTitle(title);

  const { done, colors, active, later } = useMemo(() => {
    const oldestFirst = activities.filter((entry) => isInRange(entry, range, now)).reverse();
    const done = oldestFirst.filter(isDone);
    const last = Math.max(1, done.length - 1);
    const parts = goals.map((goal): Part => {
      const own = oldestFirst.filter((activity) => activity.goal?.slug === goal.slug);
      return { goal, done: own.filter(isDone), planned: own.filter((entry) => !isDone(entry)) };
    });
    return {
      done,
      colors: new Map(done.map(({ id }, index) => [id, rampColor(index / last)])),
      active: parts.filter((part) => part.done.length > 0),
      later: parts.filter((part) => part.done.length === 0 && part.planned.length > 0),
    };
  }, [activities, goals, range, now]);

  return (
    <article className="overflow-hidden rounded-3xl border border-line bg-surface print:overflow-visible print:rounded-none print:border-0 print:bg-transparent">
      <Cover label={label} now={now} colors={[...colors.values()]} />
      <div className="report-pages">
        <Sheet title={title}>
          <Overview range={range} label={label} done={done} parts={active} colors={colors} />
        </Sheet>
        {active.map((part, index) => (
          <Sheet key={part.goal.slug} title={title} detail={part.goal.title}>
            <GoalSheet
              {...part}
              place={`Goal ${index + 1} of ${active.length}`}
              colors={colors}
              fullNotes={fullNotes}
            />
          </Sheet>
        ))}
        {later.length > 0 && (
          <Sheet title={title} detail="Planned goals">
            <PlannedGoals parts={later} />
          </Sheet>
        )}
      </div>
    </article>
  );
}

function Cover({ label, now, colors }: { label: string; now: string; colors: string[] }) {
  return (
    <header className="report-cover night relative flex flex-col justify-between gap-10 overflow-hidden bg-canvas p-5 text-ink sm:p-12">
      <div aria-hidden="true" className="glow absolute inset-0" />
      <p className="relative flex items-center gap-3 text-lg font-semibold tracking-tight">
        <span aria-hidden="true" className="ramp-bar h-3.5 w-3.5 rounded-full" />
        {site.owner}
      </p>
      <figure className="relative ml-auto w-full max-w-[26rem] print:max-w-[138mm]">
        <Disc colors={colors} />
        <figcaption className="mt-5 text-center text-xs text-muted">
          One coloured dot for each completed activity, oldest in the centre
        </figcaption>
      </figure>
      <div className="relative">
        <h2 className="max-w-[12ch] text-[2.5rem] font-semibold leading-[1.02] tracking-[-0.045em] sm:text-[3.75rem] print:text-[46pt]">
          {TITLE}
        </h2>
        <p className="mt-5 text-2xl tracking-tight text-muted print:text-[18pt]">{label}</p>
        <div className="ramp-bar mt-9 h-0.5" />
        <p className="mt-5 flex flex-wrap justify-between gap-x-6 gap-y-1 text-sm text-muted">
          <span>Prepared on {formatDate(now)}</span>
          <a href={site.url}>{site.url.replace("https://", "")}</a>
        </p>
      </div>
    </header>
  );
}

function discStep(count: number): number {
  let step = Math.ceil(SMALLEST_DISC / count);
  while (Math.abs(step * GOLDEN_TURN - Math.round(step * GOLDEN_TURN)) < SPREAD_TURN) step++;
  return step;
}

function Disc({ colors }: { colors: string[] }) {
  const count = Math.max(1, colors.length);
  const step = discStep(count);
  const places = count * step;
  const spread = 98 / (Math.sqrt(places) + 0.62);
  return (
    <svg viewBox="-100 -100 200 200" aria-hidden="true" className="block w-full">
      {[...Array(places).keys()].map((place) => {
        const distance = spread * Math.sqrt(place + 0.5);
        const angle = place * GOLDEN_TURN * 2 * Math.PI;
        const color = colors[place / step];
        return (
          <circle
            key={place}
            cx={distance * Math.cos(angle)}
            cy={distance * Math.sin(angle)}
            r={spread * (color ? 0.66 : 0.2)}
            style={{ fill: color ?? "var(--color-grid)" }}
          />
        );
      })}
    </svg>
  );
}

function Sheet({
  title,
  detail,
  children,
}: {
  title: string;
  detail?: string;
  children: ReactNode;
}) {
  return (
    <section className="sheet">
      <div aria-hidden="true" className="sheet-top hidden">
        <p className="flex h-[24mm] items-start justify-between gap-10 px-[18mm] pt-[11mm] text-xs text-muted">
          <span>{title}</span>
          <span className="text-right">{detail}</span>
        </p>
      </div>
      <div>{children}</div>
      <div aria-hidden="true" className="sheet-end hidden">
        <div className="h-[18mm]" />
      </div>
    </section>
  );
}

const inset = "px-5 sm:px-12 print:px-[18mm]";

function Overview({
  range,
  label,
  done,
  parts,
  colors,
}: {
  range: Range;
  label: string;
  done: Activity[];
  parts: Part[];
  colors: Colors;
}) {
  const topics = topicsOf(done);
  const { unit, groups } = groupByTime(done, range);
  const figures = [
    ["Activities completed", done.length],
    ["Goals", parts.length],
    ["With learning notes", done.filter(({ notes }) => notes).length],
    ["With a source link", done.filter(hasLink).length],
  ] as const;
  return (
    <div className={cn(inset, "py-10 sm:py-14 print:py-0")}>
      <div aria-hidden="true" className="ramp-bar mb-4 h-1 w-12 rounded-full" />
      <h3 className="text-[1.75rem] font-semibold leading-tight tracking-[-0.035em] print:text-[24pt]">
        Overview
      </h3>
      <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-7 rounded-2xl bg-raised px-6 py-5 sm:grid-cols-4">
        {figures.map(([name, value]) => (
          <div key={name} className="flex flex-col">
            <dt className="order-last mt-1.5 text-sm text-muted">{name}</dt>
            <dd className="text-[2.5rem] font-semibold leading-none tracking-[-0.045em] tabular-nums">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <GoalIndex parts={parts} />
      <div className="mt-9 print:break-inside-avoid">
        <h4 className="text-lg font-semibold tracking-tight">Activities in each {unit}</h4>
        <Columns groups={groups} colors={colors} label={label} />
      </div>
      <div className="mt-9 grid gap-x-12 gap-y-9 sm:grid-cols-2 print:break-inside-avoid">
        <Bars
          title="Types of activity"
          rows={groupByType(done).map(({ key, items }) => [key, items.length])}
        />
        <Bars
          title={topics.length > TOPICS ? `Top ${TOPICS} of ${topics.length} topics` : "Topics"}
          rows={topics.slice(0, TOPICS)}
        />
      </div>
    </div>
  );
}

function Columns({
  groups,
  colors,
  label,
}: {
  groups: Group<Activity>[];
  colors: Colors;
  label: string;
}) {
  const isSmall = Math.max(...groups.map(({ items }) => items.length)) > FEW;
  return (
    <ol aria-label={label} className="mt-5 flex items-end gap-1.5">
      {groups.map(({ key, label: name, short, items }) => (
        <li key={key} className="min-w-0 flex-1">
          <span aria-hidden="true" className="flex flex-wrap-reverse gap-[2px]">
            {items.map(({ id }) => (
              <span
                key={id}
                className={cn("rounded-full", isSmall ? "size-[7px]" : "size-[10px]")}
                style={{ backgroundColor: colors.get(id) }}
              />
            ))}
          </span>
          <span className="mt-2 block border-t border-line pt-1.5 text-xs text-muted">
            <span className="sr-only">{name}: </span>
            <span aria-hidden="true">{short}</span>
            <span className="block text-sm font-semibold tabular-nums text-ink">
              {items.length}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}

function Bars({ title, rows }: { title: string; rows: [name: string, count: number][] }) {
  const longest = rows[0]?.[1] ?? 1;
  return (
    <div>
      <h4 className="text-lg font-semibold tracking-tight">{title}</h4>
      <ul className="mt-3 text-sm">
        {rows.map(([name, count]) => (
          <li key={name} className="grid grid-cols-[10.5rem_1fr_2rem] items-center gap-3 py-[3px]">
            <span className="text-muted">{name}</span>
            <span aria-hidden="true" className="h-1.5 rounded-full bg-raised">
              <span
                className="block h-full min-w-1.5 rounded-full bg-ramp-1"
                style={{ width: `${(count / longest) * 100}%` }}
              />
            </span>
            <span className="text-right font-medium tabular-nums">{count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const goalStatus = { open: "In progress", upcoming: "Planned", completed: "Completed" };

const span = (items: Activity[]) => formatSpan(items[0]?.full_date, items.at(-1)?.full_date);

function GoalIndex({ parts }: { parts: Part[] }) {
  return (
    <div className="mt-9">
      <h4 className="text-lg font-semibold tracking-tight print:break-after-avoid">Goals</h4>
      <ol className="mt-3 border-b border-line text-sm">
        {parts.map(({ goal, done }, index) => (
          <li
            key={goal.slug}
            className="grid grid-cols-[1.5rem_1fr_auto] items-baseline gap-x-3 gap-y-0.5 border-t border-line py-2 sm:grid-cols-[1.5rem_1fr_5.5rem_10.5rem_2rem] print:break-inside-avoid"
          >
            <span className="tabular-nums text-muted">{index + 1}</span>
            <a href={`#report-${goal.slug}`} className="font-medium">
              {goal.title}
            </a>
            <span className="text-muted max-sm:order-last max-sm:col-start-2">
              {goalStatus[goal.status]}
            </span>
            <span className="text-muted max-sm:order-last max-sm:col-start-2">{span(done)}</span>
            <span className="text-right font-medium tabular-nums">{done.length}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function GoalSheet({
  goal,
  done,
  planned,
  place,
  colors,
  fullNotes,
}: Part & { place: string; colors: Colors; fullNotes: boolean }) {
  const facts = [
    ["Status", goalStatus[goal.status]],
    ["Dates", span(done)],
    ["Completed", activityCount(done.length)],
  ] as const;
  return (
    <>
      <header
        id={`report-${goal.slug}`}
        className={cn(
          inset,
          "report-band night relative scroll-mt-16 overflow-hidden bg-canvas py-10 text-ink sm:py-12",
        )}
      >
        <div aria-hidden="true" className="glow absolute inset-0" />
        <div className="relative">
          <p className="flex items-center gap-2.5 text-sm font-medium text-muted">
            <span aria-hidden="true" className="ramp-bar h-1 w-8 rounded-full" />
            {place}
          </p>
          <h3 className="mt-3 max-w-[34ch] text-[1.75rem] font-semibold leading-[1.12] tracking-[-0.035em] print:text-[24pt]">
            {goal.title}
          </h3>
          <p className="mt-4 max-w-[84ch] leading-relaxed text-muted">
            {fullNotes ? goal.description : shorten(goal.description)}
          </p>
          <dl className="mt-6 flex flex-wrap gap-x-12 gap-y-4">
            {facts.map(([name, value]) => (
              <div key={name}>
                <dt className="text-xs text-muted">{name}</dt>
                <dd className="mt-0.5 font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>
      <div className={cn(inset, "pt-8 pb-6 sm:pb-10 print:pt-7 print:pb-0")}>
        <ol>
          {done.map((activity) => (
            <Row
              key={activity.id}
              activity={activity}
              color={colors.get(activity.id)}
              fullNotes={fullNotes}
            />
          ))}
        </ol>
        {planned.length > 0 && (
          <>
            <h4 className="mt-4 mb-3 text-lg font-semibold tracking-tight print:break-after-avoid">
              Planned next
            </h4>
            <PlannedList items={planned} />
          </>
        )}
      </div>
    </>
  );
}

function Row({
  activity,
  color,
  fullNotes,
}: {
  activity: Activity;
  color: string | undefined;
  fullNotes: boolean;
}) {
  const { title, full_date, format, notes, references } = activity;
  return (
    <li
      className={cn(
        "group grid grid-cols-[0.75rem_1fr] gap-x-4 sm:grid-cols-[7rem_0.75rem_1fr] sm:gap-x-5",
        !fullNotes && "print:break-inside-avoid",
      )}
    >
      <p className="text-sm leading-5 text-muted max-sm:col-start-2 sm:text-right">
        <span className="font-medium tabular-nums text-ink">{formatDate(full_date)}</span>
        <span className="max-sm:before:content-['_·_'] sm:block">{format?.name}</span>
      </p>
      <span
        aria-hidden="true"
        className="rail relative group-last:bg-none max-sm:col-start-1 max-sm:row-span-2 max-sm:row-start-1"
      >
        <span
          className="absolute top-1 left-0 size-3 rounded-full ring-4 ring-surface"
          style={{ backgroundColor: color }}
        />
      </span>
      <div className="min-w-0 pb-6 max-sm:col-start-2 print:pb-5 print:group-last:pb-0">
        <p className="font-semibold leading-5 print:break-after-avoid">{title}</p>
        {notes && !fullNotes && <p className="mt-1.5 leading-relaxed">{summary(notes)}</p>}
        {notes && fullNotes && (
          <div className="prose prose-sm prose-notes mt-2 max-w-none">
            <Suspense>
              <Markdown>{notes}</Markdown>
            </Suspense>
          </div>
        )}
        {references && (
          <p className="mt-1.5 whitespace-pre-line wrap-anywhere text-xs leading-5 text-muted print:break-before-avoid">
            <References text={references.replace(/\n{2,}/g, "\n")} isShort />
          </p>
        )}
      </div>
    </li>
  );
}

function PlannedList({ items }: { items: Activity[] }) {
  return (
    <ol className="border-b border-line text-sm">
      {items.map(({ id, title, full_date, format, status }) => (
        <li
          key={id}
          className="grid gap-x-6 gap-y-0.5 border-t border-line py-2 sm:grid-cols-[6rem_1fr_8rem] print:break-inside-avoid print:first:break-after-avoid"
        >
          <span className="tabular-nums text-muted">{formatDate(full_date)}</span>
          <span className="font-medium">{title}</span>
          <span className="text-muted sm:text-right">
            {format?.name}
            {status === "in_progress" && ` (${statusLabels[status]})`}
          </span>
        </li>
      ))}
    </ol>
  );
}

function PlannedGoals({ parts }: { parts: Part[] }) {
  return (
    <div className={cn(inset, "py-10 sm:py-14 print:py-0")}>
      <div aria-hidden="true" className="ramp-bar mb-4 h-1 w-12 rounded-full" />
      <h3 className="text-[1.75rem] font-semibold leading-tight tracking-[-0.035em] print:text-[24pt]">
        Planned goals
      </h3>
      {parts.map(({ goal, planned }) => (
        <section key={goal.slug} className="mt-8 first-of-type:mt-7">
          <h4 className="mb-3 text-lg font-semibold leading-snug tracking-tight print:break-after-avoid">
            {goal.title}
          </h4>
          <PlannedList items={planned} />
        </section>
      ))}
    </div>
  );
}
