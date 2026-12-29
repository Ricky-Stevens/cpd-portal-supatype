import type { MouseEvent, ReactNode } from "react";
import { Link } from "wouter";
import { type Entry, type Goal, goalProgress, groupByType } from "../data";
import { cn } from "../lib/cn";
import { formatSpan } from "../lib/dates";
import { rampColor, recency } from "../lib/ramp";

export const TITLE_TRANSITION = "goal-title";

function nameTitle(event: MouseEvent<HTMLAnchorElement>) {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const title = event.currentTarget.querySelector("h3");
  if (title) title.style.viewTransitionName = TITLE_TRANSITION;
}

function Card({
  goal,
  className,
  children,
}: {
  goal: Goal;
  className: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={`/goal/${goal.slug}`}
      onClick={nameTitle}
      className={cn("spot rise flex h-full flex-col rounded-3xl border", className)}
    >
      {children}
    </Link>
  );
}

export function OpenCard({ goal }: { goal: Goal }) {
  return (
    <Card goal={goal} className="border-line bg-surface/80 p-6 sm:p-7">
      <h3 className="w-fit text-xl font-semibold leading-snug tracking-tight sm:text-2xl">
        {goal.title}
      </h3>
      <p className="mt-3 mb-6 line-clamp-3 leading-relaxed text-muted">{goal.description}</p>
      <Breakdown activities={goal.activities} />
      <p className="mt-6 text-sm text-muted">{goalProgress(goal)}</p>
    </Card>
  );
}

function Breakdown({ activities }: { activities: Entry[] }) {
  return (
    <ul className="mt-auto space-y-2.5 text-sm">
      {groupByType(activities).map(({ key, items }) => (
        <li key={key} className="grid grid-cols-[7.25rem_1fr_auto] gap-x-3">
          <span className="text-muted">{key}</span>
          <span aria-hidden="true" className="flex flex-wrap gap-[3px] pt-1.5">
            {items.map((entry) => (
              <span
                key={entry.id}
                className={cn(
                  "size-2 rounded-full border border-current",
                  entry.status !== "upcoming" && "bg-current",
                )}
                style={{ color: rampColor(recency(entry.full_date)) }}
              />
            ))}
          </span>
          <span className="tabular-nums">{items.length}</span>
        </li>
      ))}
    </ul>
  );
}

export function NextCard({ goal }: { goal: Goal }) {
  return (
    <Card goal={goal} className="border-dashed border-edge/60 bg-canvas/60 p-5">
      <h3 className="mb-4 w-fit font-medium leading-snug">{goal.title}</h3>
      <Breakdown activities={goal.activities} />
      <p className="pt-4 text-sm text-muted">{goalProgress(goal)}</p>
    </Card>
  );
}

export function DoneCard({ goal }: { goal: Goal }) {
  return (
    <Card goal={goal} className="border-line bg-surface/80 p-6">
      <h3 className="w-fit text-lg font-semibold leading-snug tracking-tight mb-5">{goal.title}</h3>
      <Breakdown activities={goal.activities} />
      <p className="flex flex-wrap justify-between gap-x-4 pt-5 text-sm text-muted">
        <span>{goalProgress(goal)}</span>
        <span>{formatSpan(goal.firstDate, goal.lastDate)}</span>
      </p>
    </Card>
  );
}

export function GoalRow({ goal }: { goal: Goal }) {
  return (
    <Link
      href={`/goal/${goal.slug}`}
      onClick={nameTitle}
      className="flex flex-col gap-x-6 gap-y-1 px-5 py-3.5 transition-colors hover:bg-raised sm:flex-row sm:items-baseline sm:px-6"
    >
      <h3 className="min-w-0 flex-1 font-medium text-ink">{goal.title}</h3>
      <p className="flex shrink-0 gap-x-6 text-sm text-muted">
        <span>{goalProgress(goal)}</span>
        <span className="sm:w-44 sm:text-right">{formatSpan(goal.firstDate, goal.lastDate)}</span>
      </p>
    </Link>
  );
}
