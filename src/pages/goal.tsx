import { Link } from "wouter";
import { ActivityBlade } from "../components/activity-blade";
import { ActivityCard } from "../components/activity-items";
import { TITLE_TRANSITION } from "../components/goal-items";
import { Icon } from "../components/icons";
import { LoadMore, nextPageLoader } from "../components/load-more";
import { LoadError, Spinner } from "../components/messages";
import { Topics } from "../components/topics";
import { type Goal, goalProgress } from "../data";
import { formatRange } from "../lib/dates";
import { usePageMeta } from "../lib/hooks";
import { goalLabels } from "../lib/status";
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
    goalLabels[goal.status],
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
  const activities = useActivities({ goal: slug });
  if (activities.isPending) return <Spinner />;
  if (!activities.data) return <LoadError onRetry={activities.refetch} />;
  return (
    <>
      <h2 className="mt-14 mb-5 text-lg font-semibold tracking-tight">Activities</h2>
      {activities.data.length === 0 && <p className="text-muted">No activities yet</p>}
      <div data-glow className="grid gap-4 md:grid-cols-2">
        {activities.data.map((activity) => (
          <ActivityCard key={activity.id} activity={activity} showGoal={false} />
        ))}
      </div>
      <LoadMore pages={activities} />
      <ActivityBlade activities={activities.data} loadMore={nextPageLoader(activities)} />
    </>
  );
}
