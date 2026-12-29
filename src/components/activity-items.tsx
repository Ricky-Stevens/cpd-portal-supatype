import { Link } from "wouter";
import type { Activity } from "../data";
import { formatDate } from "../lib/dates";
import { useWithParam } from "../lib/hooks";
import { statusLabels } from "../lib/status";
import { stripMarkdown } from "../lib/strip-markdown";

interface ItemProps {
  activity: Activity;
  showGoal: boolean;
}

const openedHere = { openedHere: true };

const facts = ({ status, full_date, format }: Activity) =>
  [status !== "completed" && statusLabels[status], formatDate(full_date), format?.name]
    .filter(Boolean)
    .join(" · ");

export function ActivityCard({ activity, showGoal }: ItemProps) {
  const withParam = useWithParam();
  return (
    <Link
      href={withParam("activity", activity.id)}
      state={openedHere}
      aria-haspopup="dialog"
      className="flex h-full flex-col rounded-2xl border border-line bg-surface p-5 transition-[border-color,translate,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-edge hover:shadow-lg hover:shadow-ink/5"
    >
      <p className="font-medium leading-snug text-ink">{activity.title}</p>
      {showGoal && activity.goal && (
        <p className="mt-1 text-sm text-muted">{activity.goal.title}</p>
      )}
      {activity.notes && (
        <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-muted">
          {stripMarkdown(activity.notes)}
        </p>
      )}
      <p className="mt-auto pt-4 text-sm text-ink">{facts(activity)}</p>
    </Link>
  );
}

export function ActivityRow({ activity, showGoal }: ItemProps) {
  const withParam = useWithParam();
  return (
    <Link
      href={withParam("activity", activity.id)}
      state={openedHere}
      aria-haspopup="dialog"
      className="flex flex-col gap-x-6 gap-y-1 px-5 py-3.5 transition-colors hover:bg-raised lg:flex-row lg:items-baseline"
    >
      <span className="min-w-0 flex-1">
        <span className="font-medium text-ink">{activity.title}</span>
        {showGoal && activity.goal && (
          <span className="block text-sm text-muted">{activity.goal.title}</span>
        )}
      </span>
      <span className="shrink-0 text-sm text-muted">{facts(activity)}</span>
    </Link>
  );
}
