import { Link } from "wouter";
import type { Activity } from "../data";
import { formatDate } from "../lib/dates";
import { useWithParam } from "../lib/hooks";
import { statusLabels } from "../lib/status";
import { finding, stripMarkdown } from "../lib/strip-markdown";

const openedHere = { openedHere: true };

export function ActivityCard({ activity, showGoal }: { activity: Activity; showGoal: boolean }) {
  const withParam = useWithParam();
  const { title, status, full_date, format, goal, notes } = activity;
  const find = finding(notes);
  const facts = [
    status !== "completed" && statusLabels[status],
    format?.name,
    formatDate(full_date),
  ];
  return (
    <Link
      href={withParam("activity", activity.id)}
      state={openedHere}
      aria-haspopup="dialog"
      className="spot rise flex h-full flex-col rounded-3xl border border-line bg-surface/80 p-5 sm:p-6"
    >
      <p className="text-sm text-muted">{facts.filter(Boolean).join(" · ")}</p>
      <p className="mt-2 font-semibold leading-snug tracking-tight">{title}</p>
      {find && <p className="ramp-edge mt-4 line-clamp-5 pl-4 leading-relaxed">{find}</p>}
      {!find && notes && (
        <p className="mt-3 line-clamp-3 leading-relaxed text-muted">{stripMarkdown(notes)}</p>
      )}
      {showGoal && goal && <p className="mt-auto pt-5 text-sm text-muted">{goal.title}</p>}
    </Link>
  );
}
