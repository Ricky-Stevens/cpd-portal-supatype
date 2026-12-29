import { useCallback, useMemo, useRef, useState } from "react";
import { ActivityBlade } from "../components/activity-blade";
import { ActivityCard, ActivityRow } from "../components/activity-items";
import { CountUp } from "../components/count-up";
import { Icon } from "../components/icons";
import { LoadMore, nextPageLoader } from "../components/load-more";
import { LoadError } from "../components/messages";
import { countByMonth, groupByMonth } from "../data";
import { currentMonth, formatMonth } from "../lib/dates";
import { useViewMode } from "../lib/hooks";
import { useActivities, useGoals } from "../queries";
import { useStore } from "../store";

const HEADER_OFFSET = 72;

export function TimelinePage() {
  const year = useStore((state) => state.year);
  const status = useStore((state) => state.activityStatus);
  const viewMode = useViewMode();
  const { data: goals } = useGoals();
  const activities = useActivities({ status, year });
  const months = useMemo(() => groupByMonth(activities.data ?? []), [activities.data]);
  const totals = useMemo(() => countByMonth(goals ?? [], status), [goals, status]);
  const thisMonth = currentMonth();
  const jumpMonth = months.find(([month]) => month <= thisMonth)?.[0];
  const { watch, isPast, jump } = useJumpTarget();

  if (activities.isPending) return <TimelineSkeleton />;
  if (!activities.data) return <LoadError onRetry={activities.refetch} />;

  return (
    <>
      {months.length === 0 && (
        <div className="mt-16 text-center text-stone-400">No activities found</div>
      )}
      {months.length > 0 && (
        <div className="relative mt-6">
          <div className="absolute left-5 top-0 bottom-0 w-px bg-gradient-to-b from-amber-300 via-stone-200 to-stone-100 sm:left-6" />
          {months.map(([month, items]) => (
            <div
              key={month}
              ref={month === jumpMonth ? watch : undefined}
              className="mb-8 scroll-mt-20"
            >
              <div className="relative mb-3 flex items-center">
                <div className="z-10 flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-700 ring-2 ring-amber-300 sm:h-12 sm:w-12 sm:text-sm">
                  <CountUp to={totals.get(month) ?? items.length} duration={0.8} />
                </div>
                <h2 className="ml-4 text-lg font-semibold text-stone-800">{formatMonth(month)}</h2>
              </div>
              {viewMode === "rows" ? (
                <div className="ml-5 flex flex-col gap-0 divide-y divide-stone-100 border-l border-stone-100 pl-8 sm:ml-6 sm:pl-10">
                  {items.map((activity, index) => (
                    <ActivityRow key={activity.id} activity={activity} index={index} showGoal />
                  ))}
                </div>
              ) : (
                <div className="ml-5 grid grid-cols-1 gap-2 border-l border-stone-100 pl-8 sm:ml-6 sm:grid-cols-2 sm:pl-10">
                  {items.map((activity, index) => (
                    <ActivityCard key={activity.id} activity={activity} index={index} showGoal />
                  ))}
                </div>
              )}
            </div>
          ))}
          <LoadMore pages={activities} />
        </div>
      )}
      {isPast && (
        <button
          type="button"
          onClick={jump}
          className="fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-amber-300 bg-white/95 px-4 py-2 text-sm font-medium text-amber-700 shadow-lg shadow-stone-900/10 backdrop-blur-sm transition-colors hover:bg-amber-50"
        >
          <Icon name="clock" strokeWidth={2.5} className="h-3.5 w-3.5" />
          {jumpMonth === thisMonth ? "Jump to this month" : "Jump to latest month"}
        </button>
      )}
      <ActivityBlade activities={activities.data} loadMore={nextPageLoader(activities)} />
    </>
  );
}

function useJumpTarget() {
  const target = useRef<HTMLDivElement>(null);
  const [isPast, setIsPast] = useState(false);

  const watch = useCallback((element: HTMLDivElement) => {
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

  const jump = () => target.current?.scrollIntoView({ block: "start" });
  return { watch, isPast, jump };
}

function TimelineSkeleton() {
  return (
    <div className="mt-6 min-h-screen space-y-3">
      {["a", "b", "c", "d", "e"].map((id) => (
        <div
          key={id}
          className="h-20 animate-pulse rounded-lg border border-stone-200 bg-stone-50"
        />
      ))}
    </div>
  );
}
