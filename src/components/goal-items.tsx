import type { MouseEvent } from "react";
import { Link } from "wouter";
import { type Goal, goalProgress } from "../data";
import { formatSpan } from "../lib/dates";
import { DotStrip } from "./dot-chart";

export const TITLE_TRANSITION = "goal-title";

function nameTitle(event: MouseEvent<HTMLAnchorElement>) {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const title = event.currentTarget.querySelector("h4");
  if (title) title.style.viewTransitionName = TITLE_TRANSITION;
}

export function GoalCard({ goal }: { goal: Goal }) {
  return (
    <Link
      href={`/goal/${goal.slug}`}
      onClick={nameTitle}
      className="group flex h-full flex-col rounded-2xl border border-line bg-surface p-5 transition-[border-color,translate,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-edge hover:shadow-lg hover:shadow-ink/5 sm:p-6"
    >
      <h4 className="w-fit text-lg font-semibold leading-snug tracking-tight text-ink">
        {goal.title}
      </h4>
      <p className="mt-2 mb-5 line-clamp-2 text-[15px] leading-relaxed text-muted">
        {goal.description}
      </p>
      <div className="mt-auto">
        <DotStrip entries={goal.activities} />
        <p className="mt-3 flex flex-wrap justify-between gap-x-4 text-sm text-muted">
          <span className="text-ink">{goalProgress(goal)}</span>
          <span>{formatSpan(goal.firstDate, goal.lastDate)}</span>
        </p>
      </div>
    </Link>
  );
}

export function GoalRow({ goal }: { goal: Goal }) {
  return (
    <Link
      href={`/goal/${goal.slug}`}
      onClick={nameTitle}
      className="flex flex-col gap-x-6 gap-y-1 px-5 py-3.5 transition-colors hover:bg-raised sm:flex-row sm:items-baseline"
    >
      <h4 className="min-w-0 flex-1 font-medium text-ink">{goal.title}</h4>
      <p className="flex shrink-0 gap-x-6 text-sm text-muted">
        <span>{goalProgress(goal)}</span>
        <span className="sm:w-44 sm:text-right">{formatSpan(goal.firstDate, goal.lastDate)}</span>
      </p>
    </Link>
  );
}
