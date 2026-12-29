import { Link } from "wouter";
import { ActivityBlade } from "../components/activity-blade";
import { ActivityCard, ActivityRow } from "../components/activity-items";
import { StatusBadge, Tags } from "../components/badges";
import { CountUp } from "../components/count-up";
import { Icon } from "../components/icons";
import { LoadMore, nextPageLoader } from "../components/load-more";
import { LoadError, Spinner } from "../components/messages";
import { ViewToggle } from "../components/view-toggle";
import { activityCount, type Goal } from "../data";
import { cn } from "../lib/cn";
import { formatRange } from "../lib/dates";
import { usePageMeta, useViewMode } from "../lib/hooks";
import { tones } from "../lib/status";
import { useActivities, useGoals } from "../queries";
import { goalMeta } from "../site";
import { NotFoundPage } from "./not-found";

export function GoalPage({ slug }: { slug: string }) {
  const viewMode = useViewMode();
  const goals = useGoals();
  const activities = useActivities({ goal: slug });
  const goal = goals.data?.find((item) => item.slug === slug);

  if (goals.isPending || activities.isPending) return <Spinner />;
  if (!goals.data || !activities.data) {
    return (
      <LoadError
        onRetry={() => {
          goals.refetch();
          activities.refetch();
        }}
      />
    );
  }
  if (!goal) return <NotFoundPage />;

  return (
    <>
      <GoalHead goal={goal} />
      <Link
        href="/"
        className="mb-4 flex w-fit items-center gap-1 text-sm text-stone-400 transition hover:text-amber-600"
      >
        <Icon name="chevronLeft" className="h-4 w-4" />
        Back to goals
      </Link>

      <GoalSummary goal={goal} />

      <div className="mt-4 flex items-center justify-between">
        <p className="text-sm text-stone-400">{activityCount(goal.activities.length)}</p>
        <div className="hidden sm:block">
          <ViewToggle />
        </div>
      </div>

      {viewMode === "rows" ? (
        <div className="mt-2 flex flex-col gap-0 divide-y divide-stone-100 overflow-hidden rounded-xl border border-stone-200 bg-white/80 shadow-sm">
          {activities.data.map((activity, index) => (
            <ActivityRow key={activity.id} activity={activity} index={index} showGoal={false} />
          ))}
        </div>
      ) : (
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {activities.data.map((activity, index) => (
            <ActivityCard key={activity.id} activity={activity} index={index} showGoal={false} />
          ))}
        </div>
      )}

      <LoadMore pages={activities} />
      <ActivityBlade activities={activities.data} loadMore={nextPageLoader(activities)} />
    </>
  );
}

function GoalHead({ goal }: { goal: Goal }) {
  usePageMeta(goalMeta(goal));
  return null;
}

function GoalSummary({ goal }: { goal: Goal }) {
  return (
    <div
      className={cn(
        "rounded-xl border bg-white/80 p-4 shadow-sm backdrop-blur-sm sm:p-6",
        tones[goal.status].panel,
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-xl font-bold text-stone-900 sm:text-2xl">{goal.title}</h2>
        <StatusBadge status={goal.status} />
      </div>
      {goal.firstDate && (
        <p className="mt-1 text-xs text-stone-400">{formatRange(goal.firstDate, goal.lastDate)}</p>
      )}
      <p className="mt-2 text-sm text-stone-600 sm:text-base">{goal.description}</p>

      {goal.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Tags tags={goal.tags} size="px-2.5 text-xs" />
        </div>
      )}

      {goal.activities.length > 0 && (
        <div className="mt-4 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-stone-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 transition-all duration-500"
              style={{ width: `${goal.percent}%` }}
            />
          </div>
          <span className="text-xs font-medium tabular-nums text-stone-500">{goal.percent}%</span>
        </div>
      )}

      <div className="mt-4 flex gap-3">
        <Stat label="Upcoming" value={goal.counts.upcoming} color="bg-orange-50 text-orange-600" />
        <Stat label="In Progress" value={goal.counts.in_progress} color="bg-sky-50 text-sky-600" />
        <Stat label="Done" value={goal.counts.completed} color="bg-emerald-50 text-emerald-600" />
      </div>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className={cn("rounded-lg px-3 py-2 text-center", color)}>
      <p className="text-lg font-bold">
        <CountUp to={value} duration={1.2} />
      </p>
      <p className="text-xs opacity-70">{label}</p>
    </div>
  );
}
