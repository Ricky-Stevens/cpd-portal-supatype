import { type Activity, PAGE_SIZE } from "../data";
import { cn } from "../lib/cn";
import { formatDate } from "../lib/dates";
import { tones } from "../lib/status";
import { stripMarkdown } from "../lib/strip-markdown";
import { FormatBadge, StatusBadge, Tags } from "./badges";
import { MotionLink } from "./motion-link";
import { SpotlightCard } from "./spotlight-card";

interface ItemProps {
  activity: Activity;
  index: number;
  showGoal: boolean;
}

const openedHere = { openedHere: true };

export function ActivityCard({ activity, index, showGoal }: ItemProps) {
  const tone = tones[activity.status];
  return (
    <MotionLink
      href={`?activity=${activity.id}`}
      state={openedHere}
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: (index % PAGE_SIZE) * 0.03 }}
      aria-haspopup="dialog"
    >
      <SpotlightCard
        color={tone.spotlight}
        className={cn(
          "flex h-full flex-col rounded-xl border bg-white/80 shadow-sm backdrop-blur-sm transition-all hover:shadow-md",
          tone.card,
        )}
      >
        <StatusBadge status={activity.status} inCorner />

        <div className="flex gap-4 p-4 pb-2">
          <div className="min-w-0 flex-1">
            <p className="pr-24 font-medium text-stone-800">{activity.title}</p>
            {showGoal && activity.goal && (
              <p className="mt-0.5 text-xs text-amber-600">{activity.goal.title}</p>
            )}
            {activity.notes && (
              <p className="mt-1.5 line-clamp-2 text-sm text-stone-500">
                {stripMarkdown(activity.notes)}
              </p>
            )}
          </div>
          <div className="mt-6 shrink-0">
            <span className="text-xs font-medium text-stone-400">
              {formatDate(activity.full_date)}
            </span>
          </div>
        </div>

        <div className="mt-auto flex items-end justify-between gap-2 px-4 pb-3">
          <div className="flex min-w-0 flex-wrap gap-1">
            <Tags tags={activity.tags} size="px-2 text-[10px]" />
          </div>
          <div className="shrink-0">
            <FormatBadge format={activity.format} />
          </div>
        </div>
      </SpotlightCard>
    </MotionLink>
  );
}

export function ActivityRow({ activity, index, showGoal }: ItemProps) {
  const tone = tones[activity.status];
  return (
    <MotionLink
      href={`?activity=${activity.id}`}
      state={openedHere}
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: (index % PAGE_SIZE) * 0.015 }}
      whileHover={{ y: -1 }}
      aria-haspopup="dialog"
      className={cn(
        "flex items-center gap-3 border-l-4 bg-white/80 px-4 py-2.5 transition-all duration-150 hover:bg-stone-50/80",
        tone.edge,
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <span className={cn("h-2 w-2 shrink-0 rounded-full", tone.dot)} />
        <span className="line-clamp-2 text-sm font-medium text-stone-800 sm:line-clamp-1">
          {activity.title}
        </span>
        {showGoal && activity.goal && (
          <span className="hidden shrink-0 text-xs text-amber-600 sm:inline">
            {activity.goal.title}
          </span>
        )}
      </div>

      <div className="hidden shrink-0 items-center gap-2 sm:flex">
        <div className="hidden items-center gap-1 md:flex">
          <Tags tags={activity.tags} max={3} size="px-2 text-[10px]" />
        </div>
        <FormatBadge format={activity.format} />
        <span className="w-20 shrink-0 text-right text-xs text-stone-400">
          {formatDate(activity.full_date)}
        </span>
      </div>
    </MotionLink>
  );
}
