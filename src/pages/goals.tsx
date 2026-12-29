import { LayoutGroup, motion } from "motion/react";
import { Plock } from "react-plock";
import { GoalCard, GoalRow } from "../components/goal-items";
import { LoadError } from "../components/messages";
import { useViewMode } from "../lib/hooks";
import { useGoals } from "../queries";
import { useStore } from "../store";

export function GoalsPage() {
  const status = useStore((state) => state.goalStatus);
  const viewMode = useViewMode();
  const { data, isPending, refetch } = useGoals();

  if (isPending) return <GoalsSkeleton />;
  if (!data) return <LoadError onRetry={refetch} />;

  const goals = data.filter((goal) => status === "all" || goal.status === status);
  if (goals.length === 0) {
    return <div className="mt-16 text-center text-stone-400">No goals found</div>;
  }
  if (viewMode === "rows") {
    return (
      <div className="mt-6 flex flex-col gap-0 divide-y divide-stone-100 overflow-hidden rounded-xl border border-stone-200 bg-white/80 shadow-sm">
        {goals.map((goal, index) => (
          <GoalRow key={goal.slug} goal={goal} index={index} />
        ))}
      </div>
    );
  }
  return (
    <LayoutGroup>
      <Plock
        items={goals}
        columns={{ base: 1, 640: 2, 768: 3 }}
        gap={16}
        getKey={(goal) => goal.slug}
        className="mt-6"
        render={(goal) => (
          <motion.div
            layout
            layoutId={`goal-card-${goal.slug}`}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              layout: { type: "spring", stiffness: 300, damping: 30 },
              opacity: { duration: 0.25 },
              scale: { duration: 0.25 },
            }}
          >
            <GoalCard goal={goal} />
          </motion.div>
        )}
      />
    </LayoutGroup>
  );
}

function GoalsSkeleton() {
  return (
    <div className="mt-6 grid min-h-screen content-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {["a", "b", "c", "d", "e", "f"].map((id) => (
        <div
          key={id}
          className="h-48 animate-pulse rounded-xl border border-stone-200 bg-stone-50"
        />
      ))}
    </div>
  );
}
