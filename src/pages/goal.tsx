import { Link } from "wouter";
import { ActivityBlade } from "../components/activity-blade";
import { ActivityCard, ActivityRow } from "../components/activity-items";
import { DotStrip } from "../components/dot-chart";
import { TITLE_TRANSITION } from "../components/goal-items";
import { Icon } from "../components/icons";
import { LoadMore, nextPageLoader } from "../components/load-more";
import { LoadError, Spinner } from "../components/messages";
import { Topics } from "../components/topics";
import { ViewToggle } from "../components/view-toggle";
import { type Goal, goalProgress } from "../data";
import { formatRange } from "../lib/dates";
import { usePageMeta, useViewMode } from "../lib/hooks";
import { statusLabels } from "../lib/status";
import { useActivities, useGoals } from "../queries";
import { goalMeta } from "../site";
import { NotFoundPage } from "./not-found";

export function GoalPage({ slug }: { slug: string }) {
  const { data, isPending, refetch } = useGoals();
  const goal = data?.find((item) => item.slug === slug);
  if (isPending) return <Spinner />;
  if (!data) return <LoadError onRetry={refetch} />;
  return goal ? <GoalDetail goal={goal} /> : <NotFoundPage />;
}

function GoalDetail({ goal }: { goal: Goal }) {
  usePageMeta(goalMeta(goal));
  const facts = [
    statusLabels[goal.status],
    goalProgress(goal),
    formatRange(goal.firstDate, goal.lastDate),
  ];
  return (
    <>
      <div className="pt-6 sm:pt-10">
        <Link
          href="/"
          className="-ml-1 inline-flex h-8 items-center gap-1 text-sm text-muted transition-colors hover:text-ink print:hidden"
        >
          <Icon name="chevronLeft" className="h-4 w-4" />
          All goals
        </Link>
        <h1
          className="mt-3 w-fit max-w-[26ch] text-title"
          style={{ viewTransitionName: TITLE_TRANSITION }}
        >
          {goal.title}
        </h1>
        <p className="mt-4 max-w-[68ch] text-lg leading-relaxed text-muted">{goal.description}</p>
        <div className="mt-7 max-w-3xl">
          <DotStrip entries={goal.activities} />
        </div>
        <p className="mt-4 text-ink">{facts.filter(Boolean).join(" · ")}</p>
        <div className="mt-5">
          <Topics topics={goal.tags} />
        </div>
      </div>
      <GoalActivities slug={goal.slug} />
    </>
  );
}

function GoalActivities({ slug }: { slug: string }) {
  const viewMode = useViewMode();
  const activities = useActivities({ goal: slug });
  if (activities.isPending) return <Spinner />;
  if (!activities.data) return <LoadError onRetry={activities.refetch} />;
  return (
    <>
      <div className="mt-12 mb-4 flex min-h-10 items-center justify-between">
        <h2 className="text-lg font-semibold tracking-tight">Activities</h2>
        <ViewToggle />
      </div>
      {activities.data.length === 0 && <p className="text-muted">No activities yet</p>}
      {activities.data.length > 0 && viewMode === "rows" && (
        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {activities.data.map((activity) => (
            <ActivityRow key={activity.id} activity={activity} showGoal={false} />
          ))}
        </div>
      )}
      {viewMode === "grid" && (
        <div className="grid gap-3 sm:grid-cols-2">
          {activities.data.map((activity) => (
            <ActivityCard key={activity.id} activity={activity} showGoal={false} />
          ))}
        </div>
      )}
      <LoadMore pages={activities} />
      <ActivityBlade activities={activities.data} loadMore={nextPageLoader(activities)} />
    </>
  );
}
