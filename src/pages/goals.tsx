import { ActivityBlade } from "../components/activity-blade";
import { GoalCard, GoalRow } from "../components/goal-items";
import { LoadError } from "../components/messages";
import { Overview } from "../components/overview";
import { Segmented } from "../components/segmented";
import { ViewToggle } from "../components/view-toggle";
import type { Goal } from "../data";
import { useViewMode } from "../lib/hooks";
import { statusLabels } from "../lib/status";
import { useGoals } from "../queries";
import { useStore } from "../store";

const statuses = ["open", "upcoming", "completed"] as const;

export function GoalsPage() {
  const status = useStore((state) => state.goalStatus);
  const viewMode = useViewMode();
  const { data, isPending, refetch } = useGoals();

  if (isPending) return <div className="min-h-screen" />;
  if (!data) return <LoadError onRetry={refetch} />;

  const groups = statuses
    .map((item) => ({ status: item, goals: data.filter((goal) => goal.status === item) }))
    .filter(({ goals }) => goals.length > 0);

  return (
    <>
      <Overview goals={data} />
      <div className="mt-20 flex flex-wrap items-center justify-between gap-4 sm:mt-24">
        <h2 className="text-title">Goals</h2>
        <div className="flex items-center gap-2">
          <Segmented
            label="Status of the goals"
            options={[
              { label: "All", active: status === "all", select: () => show("all") },
              ...groups.map((group) => ({
                label: statusLabels[group.status],
                active: status === group.status,
                select: () => show(group.status),
              })),
            ]}
          />
          <ViewToggle />
        </div>
      </div>
      {groups
        .filter((group) => status === "all" || status === group.status)
        .map((group) => (
          <section key={group.status} className="mt-8">
            <h3 className="mb-4 font-medium text-ink">
              {statusLabels[group.status]}{" "}
              <span className="tabular-nums text-muted">{group.goals.length}</span>
            </h3>
            {viewMode === "rows" ? <Rows goals={group.goals} /> : <Cards goals={group.goals} />}
          </section>
        ))}
      <ActivityBlade activities={[]} loadMore={undefined} />
    </>
  );
}

const show = (goalStatus: Goal["status"] | "all") => useStore.setState({ goalStatus });

function Rows({ goals }: { goals: Goal[] }) {
  return (
    <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
      {goals.map((goal) => (
        <GoalRow key={goal.slug} goal={goal} />
      ))}
    </div>
  );
}

function Cards({ goals }: { goals: Goal[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {goals.map((goal) => (
        <GoalCard key={goal.slug} goal={goal} />
      ))}
    </div>
  );
}
