import { motion } from "motion/react";
import { activityCount, type Goal } from "../data";
import { cn } from "../lib/cn";
import { formatRange } from "../lib/dates";
import { tones } from "../lib/status";
import { StatusBadge, Tags } from "./badges";
import { MotionLink } from "./motion-link";
import { SpotlightCard } from "./spotlight-card";

export function GoalCard({ goal }: { goal: Goal }) {
  const tone = tones[goal.status];
  return (
    <SpotlightCard
      color={tone.spotlight}
      className={cn(
        "rounded-xl border bg-white/80 shadow-sm backdrop-blur-sm transition-all hover:shadow-md",
        tone.card,
        tone.shadow,
      )}
    >
      <StatusBadge status={goal.status} inCorner />
      <MotionLink
        href={`/goal/${goal.slug}`}
        whileHover={{ y: -2 }}
        transition={{ type: "spring", stiffness: 300 }}
        className="group block p-5"
      >
        <h2 className="pr-20 font-semibold text-stone-900 transition-colors group-hover:text-amber-700">
          {goal.title}
        </h2>
        <p className="mt-2 line-clamp-2 text-sm text-stone-500">{goal.description}</p>

        {goal.activities.length > 0 && (
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs text-stone-400">
              <span>{goal.percent}%</span>
              <span>{activityCount(goal.activities.length)}</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${goal.percent}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-400"
              />
            </div>
            <p className="mt-3 text-xs text-stone-400">
              {formatRange(goal.firstDate, goal.lastDate)}
            </p>
          </div>
        )}

        {goal.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Tags tags={goal.tags} size="px-2.5 text-[11px]" />
          </div>
        )}
      </MotionLink>
    </SpotlightCard>
  );
}

const countDots = [
  ["upcoming", "bg-orange-400"],
  ["in_progress", "bg-green-400"],
  ["completed", "bg-sky-400"],
] as const;

export function GoalRow({ goal, index }: { goal: Goal; index: number }) {
  const tone = tones[goal.status];
  return (
    <MotionLink
      href={`/goal/${goal.slug}`}
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.015 }}
      whileHover={{ y: -1 }}
      className={cn(
        "flex items-center gap-3 border-l-4 bg-white/80 px-4 py-2.5 transition-all duration-150 hover:bg-stone-50/80",
        tone.edge,
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <span className={cn("h-2 w-2 shrink-0 rounded-full", tone.dot)} />
        <span className="line-clamp-2 text-sm font-medium text-stone-800 sm:line-clamp-1">
          {goal.title}
        </span>
      </div>

      <div className="hidden items-center gap-2 text-xs tabular-nums text-stone-500 lg:flex">
        {countDots.map(
          ([status, color]) =>
            goal.counts[status] > 0 && (
              <span key={status} className="flex items-center gap-1">
                <span className={cn("h-1.5 w-1.5 rounded-full", color)} />
                {goal.counts[status]}
              </span>
            ),
        )}
      </div>

      <div className="hidden shrink-0 items-center gap-2 sm:flex">
        <div className="hidden items-center gap-1 md:flex">
          <Tags tags={goal.tags} max={2} size="px-2 text-[10px]" />
        </div>
        {goal.firstDate && (
          <span className="text-xs text-stone-400">
            {formatRange(goal.firstDate, goal.lastDate)}
          </span>
        )}
      </div>
    </MotionLink>
  );
}
