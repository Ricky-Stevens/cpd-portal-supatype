import { useCallback, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { ActivityBlade } from "../components/activity-blade";
import { ActivityCard, ActivityRow } from "../components/activity-items";
import { Icon } from "../components/icons";
import { LoadMore, nextPageLoader } from "../components/load-more";
import { LoadError, Spinner } from "../components/messages";
import { Ribbon } from "../components/ribbon";
import { Segmented } from "../components/segmented";
import { ViewToggle } from "../components/view-toggle";
import {
  type ActivityStatus,
  activityCount,
  groupByMonth,
  groupByYear,
  matches,
  type TimelineFilter,
} from "../data";
import { currentMonth } from "../lib/dates";
import { useTimelineFilter, useViewMode, useWithParam } from "../lib/hooks";
import { statusLabels } from "../lib/status";
import { useActivities, useGoals } from "../queries";
import { site } from "../site";

const HEADER_OFFSET = 72;

export function TimelinePage() {
  const filter = useTimelineFilter();
  const withParam = useWithParam();
  const [, navigate] = useLocation();
  const { data: goals, isPending, refetch } = useGoals();
  const entries = useMemo(() => goals?.flatMap((goal) => goal.activities) ?? [], [goals]);
  const found = useMemo(() => entries.filter((entry) => matches(entry, filter)), [entries, filter]);
  const years = useMemo(() => {
    const byKey = new Map(groupByYear(found).map((group) => [group.key, group]));
    return groupByYear(entries).map((group) => byKey.get(group.key) ?? { ...group, items: [] });
  }, [entries, found]);

  const change = (name: string, value: string | undefined) =>
    navigate(withParam(name, value), { replace: true });
  const statuses: ActivityStatus[] = ["completed", "upcoming"];
  if (filter.status === "in_progress" || entries.some((entry) => entry.status === "in_progress")) {
    statuses.push("in_progress");
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4 pt-8 sm:pt-14">
        <h1 className="text-title">Timeline</h1>
        <div className="flex items-center gap-2 max-sm:w-full print:hidden">
          <Segmented
            label="Status of the activities"
            options={statuses.map((status) => ({
              label: statusLabels[status],
              active: status === filter.status,
              select: () => change("status", status === "completed" ? undefined : status),
              count:
                goals && entries.filter((entry) => matches(entry, { ...filter, status })).length,
            }))}
          />
          <ViewToggle />
        </div>
      </div>
      <div className="mt-8 min-h-36 sm:min-h-40 print:hidden">
        {!goals && !isPending && <LoadError onRetry={refetch} />}
        <Ribbon
          years={years}
          year={filter.year}
          onSelect={(year) => change("year", year === "all" ? undefined : String(year))}
        />
      </div>
      <Chips filter={filter} />
      <Months filter={filter} totals={found} />
    </>
  );
}

function Chips({ filter }: { filter: TimelineFilter }) {
  const withParam = useWithParam();
  const chips = [
    { name: "year", value: filter.year === "all" ? undefined : String(filter.year) },
    { name: "type", value: filter.type },
    { name: "topic", value: filter.topic },
  ].filter(({ value }) => value);
  return (
    <div className="mt-6 flex flex-wrap items-center gap-2 empty:hidden">
      {chips.map(({ name, value }) => (
        <Link
          key={name}
          href={withParam(name, undefined)}
          replace
          onClick={() => document.querySelector("main")?.focus()}
          className="flex h-8 items-center gap-2 rounded-full bg-ink pr-2.5 pl-3.5 text-sm font-medium text-canvas transition-opacity hover:opacity-85"
        >
          {value}
          <Icon name="close" strokeWidth={2.5} className="h-3.5 w-3.5 print:hidden" />
          <span className="sr-only">Remove the {name} filter</span>
        </Link>
      ))}
    </div>
  );
}

function Months({ filter, totals }: { filter: TimelineFilter; totals: { full_date: string }[] }) {
  const viewMode = useViewMode();
  const activities = useActivities(filter);
  const months = useMemo(() => groupByMonth(activities.data ?? []), [activities.data]);
  const thisMonth = currentMonth();
  const jumpMonth = months.find(({ key }) => key <= thisMonth)?.key;
  const { watch, isPast, jump } = useJumpTarget();

  if (activities.isPending) return <Spinner />;
  if (!activities.data) return <LoadError onRetry={activities.refetch} />;

  return (
    <>
      {months.length === 0 && <p className="mt-16 text-center text-muted">No activities found</p>}
      <p className="mt-6 hidden text-sm print:block">
        This page prints only the activities on the screen. For all of them, print {site.url}
        /record/
        {filter.year}.
      </p>
      {months.map(({ key, label, items }) => (
        <section
          key={key}
          ref={key === jumpMonth ? watch : undefined}
          className="mt-10 grid scroll-mt-20 gap-x-8 gap-y-4 lg:mt-14 lg:grid-cols-[12rem_1fr]"
        >
          <div className="sticky top-14 z-10 -mx-4 flex items-baseline justify-between gap-3 bg-canvas/90 px-4 py-2.5 backdrop-blur-md sm:top-16 sm:-mx-8 sm:px-8 lg:top-24 lg:mx-0 lg:block lg:self-start lg:bg-transparent lg:p-0 lg:backdrop-blur-none print:static">
            <h2 className="text-lg font-semibold tracking-tight">{label}</h2>
            <p className="text-sm text-muted lg:mt-1">
              {activityCount(
                totals.filter(({ full_date }) => full_date.startsWith(key)).length || items.length,
              )}
            </p>
          </div>
          {viewMode === "rows" ? (
            <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
              {items.map((activity) => (
                <ActivityRow key={activity.id} activity={activity} showGoal />
              ))}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {items.map((activity) => (
                <ActivityCard key={activity.id} activity={activity} showGoal />
              ))}
            </div>
          )}
        </section>
      ))}
      <LoadMore pages={activities} />
      {isPast && (
        <button
          type="button"
          onClick={jump}
          className="fade-in fixed bottom-6 left-1/2 z-20 flex h-10 -translate-x-1/2 items-center gap-2 rounded-full bg-ink px-4 text-sm font-medium text-canvas shadow-xl transition-opacity hover:opacity-85 print:hidden"
        >
          <Icon name="clock" className="h-4 w-4" />
          {jumpMonth === thisMonth ? "Jump to this month" : "Jump to latest month"}
        </button>
      )}
      <ActivityBlade activities={activities.data} loadMore={nextPageLoader(activities)} />
    </>
  );
}

function useJumpTarget() {
  const target = useRef<HTMLElement>(null);
  const [isPast, setIsPast] = useState(false);

  const watch = useCallback((element: HTMLElement) => {
    target.current = element;
    const observer = new IntersectionObserver(
      ([entry]) =>
        setIsPast(!!entry && !entry.isIntersecting && entry.boundingClientRect.top < HEADER_OFFSET),
      { rootMargin: `-${HEADER_OFFSET}px 0px 0px 0px` },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      setIsPast(false);
    };
  }, []);

  const jump = () => target.current?.scrollIntoView();
  return { watch, isPast, jump };
}
