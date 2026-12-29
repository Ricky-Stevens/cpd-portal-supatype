import { useCallback, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import { ActivityBlade } from "../components/activity-blade";
import { ActivityCard } from "../components/activity-items";
import { Icon } from "../components/icons";
import { LoadMore, nextPageLoader } from "../components/load-more";
import { LoadError, Spinner } from "../components/messages";
import { Segmented } from "../components/segmented";
import { Select, yearChoices } from "../components/select";
import {
  type ActivityStatus,
  activityCount,
  groupByMonth,
  groupByType,
  matches,
  type TimelineFilter,
  topicsOf,
} from "../data";
import { cn } from "../lib/cn";
import { currentMonth } from "../lib/dates";
import { useTimelineFilter, useWithParam } from "../lib/hooks";
import { rampColor, recency } from "../lib/ramp";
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

  const change = (name: string, value: string | undefined) =>
    navigate(withParam(name, value), { replace: true });
  const statuses: ActivityStatus[] = ["completed", "upcoming"];
  if (filter.status === "in_progress" || entries.some((entry) => entry.status === "in_progress")) {
    statuses.push("in_progress");
  }
  const without = (change: Partial<TimelineFilter>) =>
    entries.filter((entry) => matches(entry, { ...filter, ...change }));
  const [anyTopic, anyYear, anyType] = [
    without({ topic: undefined }),
    without({ year: "all" }),
    without({ type: undefined }),
  ];
  const filters = [
    {
      name: "topic",
      label: "Topic",
      icon: "tag",
      search: "Find a topic",
      value: filter.topic,
      choices: [
        { value: undefined, label: "All topics", count: anyTopic.length },
        ...topicsOf(anyTopic).map(([value, count]) => ({ value, label: value, count })),
      ],
    },
    {
      name: "year",
      label: "Year",
      icon: "calendar",
      value: filter.year === "all" ? undefined : String(filter.year),
      choices: [
        { value: undefined, label: "All years", count: anyYear.length },
        ...yearChoices(anyYear),
      ],
    },
    {
      name: "type",
      label: "Type",
      icon: "layers",
      value: filter.type,
      choices: [
        { value: undefined, label: "All types", count: anyType.length },
        ...groupByType(anyType).map(({ key, items }) => ({
          value: key,
          label: key,
          count: items.length,
        })),
      ],
    },
  ] as const;
  const isNarrowed = filters.filter(({ value }) => value !== undefined).length > 1;

  return (
    <>
      <div className="pt-8 sm:pt-12">
        <h1 className="text-title">Timeline</h1>
        <p className="mt-3 max-w-[60ch] text-lg text-muted">
          What I worked on and what I found out, newest first.
        </p>
      </div>
      {!goals && !isPending && <LoadError onRetry={refetch} />}
      <div className="mt-6 flex flex-wrap items-center gap-2 print:hidden">
        <Segmented
          label="Status of the activities"
          options={statuses.map((status) => ({
            label: statusLabels[status],
            active: status === filter.status,
            select: () => change("status", status === "completed" ? undefined : status),
            count: goals && entries.filter((entry) => matches(entry, { ...filter, status })).length,
          }))}
        />
        <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
          {filters.map(({ name, ...select }) => (
            <Select
              key={name}
              {...select}
              placeholder={select.label}
              onChange={(value) => change(name, value)}
            />
          ))}
          {isNarrowed && (
            <button
              type="button"
              onClick={(event) => {
                event.currentTarget.parentElement?.querySelector("button")?.focus();
                navigate(
                  filter.status === "completed" ? "/timeline" : `/timeline?status=${filter.status}`,
                  { replace: true },
                );
              }}
              className="fade-in h-10 rounded-full px-3 text-sm font-medium text-muted transition-colors hover:text-ink"
            >
              Clear all
            </button>
          )}
        </div>
      </div>
      <p role="status" className="sr-only">
        {goals && activityCount(found.length)}
      </p>
      <Months filter={filter} totals={found} />
    </>
  );
}

function Months({ filter, totals }: { filter: TimelineFilter; totals: { full_date: string }[] }) {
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
        This page prints only the activities on the screen. For all of them, print {site.url}/stats.
      </p>
      <div
        aria-busy={activities.isPlaceholderData}
        className={cn(
          "story relative mt-8 transition-opacity duration-300 lg:pl-11",
          activities.isPlaceholderData && "opacity-40",
        )}
      >
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-[1.1875rem] hidden w-0.5 bg-line lg:block"
        />
        <span
          aria-hidden="true"
          className="story-line ramp-line absolute inset-y-0 left-[1.1875rem] hidden w-0.5 lg:block"
        />
        {months.map(({ key, label, items }) => (
          <section
            key={key}
            ref={key === jumpMonth ? watch : undefined}
            className="mb-10 scroll-mt-20 lg:mb-12"
          >
            <div className="sticky top-16 z-10 mb-4 flex w-fit items-center gap-3 rounded-full border border-line bg-surface/90 py-1.5 pr-5 pl-3 backdrop-blur-md sm:top-20 lg:-ml-11 print:static print:border-0">
              <span
                aria-hidden="true"
                className="size-3.5 rounded-full border-[3px] border-canvas outline-2 print:hidden"
                style={{
                  background: rampColor(recency(`${key}-15`)),
                  outlineColor: rampColor(recency(`${key}-15`)),
                }}
              />
              <h2 className="font-semibold tracking-tight">{label}</h2>
              <p className="text-sm text-muted">
                {activityCount(
                  totals.filter(({ full_date }) => full_date.startsWith(key)).length ||
                    items.length,
                )}
              </p>
            </div>
            <div data-glow className="grid gap-4 md:grid-cols-2">
              {items.map((activity) => (
                <ActivityCard key={activity.id} activity={activity} showGoal />
              ))}
            </div>
          </section>
        ))}
      </div>
      <LoadMore pages={activities} />
      {isPast && (
        <button
          type="button"
          onClick={jump}
          className="fade-in fixed bottom-6 left-1/2 z-20 flex h-10 -translate-x-1/2 items-center whitespace-nowrap gap-2 rounded-full bg-ink px-4 text-sm font-medium text-canvas shadow-xl transition-opacity hover:opacity-85 print:hidden"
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
