import { ActivityBlade } from "../components/activity-blade";
import { DoneCard, GoalRow, NextCard, OpenCard } from "../components/goal-items";
import { LoadError } from "../components/messages";
import { Segmented } from "../components/segmented";
import { ViewToggle } from "../components/view-toggle";
import type { Goal } from "../data";
import { goalLabels } from "../lib/status";
import { useGoals } from "../queries";
import { site } from "../site";
import { useStore } from "../store";

const sections = [
  { status: "open", tab: "Now" },
  { status: "upcoming", tab: "Next" },
  { status: "completed", tab: "Completed" },
] as const;

export function GoalsPage() {
  const chosen = useStore((state) => state.goalStatus);
  const viewMode = useStore((state) => state.viewMode);
  const { data, isPending, refetch } = useGoals();

  if (isPending) return <div className="min-h-screen" />;
  if (!data) return <LoadError onRetry={refetch} />;

  const groups = sections
    .map((section) => ({
      ...section,
      goals: data.filter((goal) => goal.status === section.status),
    }))
    .filter(({ goals }) => goals.length > 0);

  return (
    <>
      <h1 className="sr-only">Goals</h1>
      <p className="max-w-[46ch] pt-10 text-lg leading-relaxed text-muted sm:pt-14">{site.intro}</p>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Status of the goals"
          options={[
            { label: "All", active: chosen === "all", select: () => show("all") },
            ...groups.map(({ status, tab }) => ({
              label: tab,
              active: chosen === status,
              select: () => show(status),
            })),
          ]}
        />
        <ViewToggle />
      </div>
      {groups
        .filter(({ status }) => chosen === "all" || chosen === status)
        .map(({ status, goals }) => (
          <section key={status} className="mt-10 mb-16 sm:mb-20">
            <h2 className="mb-6 text-title">
              {goalLabels[status]}{" "}
              <span className="font-normal tabular-nums text-muted">{goals.length}</span>
            </h2>
            {viewMode === "rows" ? <Rows goals={goals} /> : <Cards status={status} goals={goals} />}
          </section>
        ))}
      <ActivityBlade activities={[]} loadMore={undefined} />
    </>
  );
}

const show = (goalStatus: Goal["status"] | "all") => useStore.setState({ goalStatus });

const cards = { open: OpenCard, upcoming: NextCard, completed: DoneCard };

function Cards({ status, goals }: { status: Goal["status"]; goals: Goal[] }) {
  const GoalCard = cards[status];
  return (
    <div data-glow className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {goals.map((goal) => (
        <GoalCard key={goal.slug} goal={goal} />
      ))}
    </div>
  );
}

const Rows = ({ goals }: { goals: Goal[] }) => (
  <div className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-surface">
    {goals.map((goal) => (
      <GoalRow key={goal.slug} goal={goal} />
    ))}
  </div>
);
