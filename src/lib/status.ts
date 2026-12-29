import type { ActivityStatus, GoalStatus } from "../data";

type Status = GoalStatus | ActivityStatus;

const green = {
  badge: "border-green-300 bg-green-50 text-green-700",
  dot: "bg-green-500",
  edge: "border-l-green-300",
  card: "border-green-300 hover:border-green-400",
  shadow: "hover:shadow-green-100/50",
  panel: "border-green-200",
  spotlight: "var(--spotlight-green)",
};

const stone = {
  badge: "border-stone-200 bg-stone-100 text-stone-500",
  dot: "bg-stone-400",
  edge: "border-l-stone-200",
  card: "border-stone-200 hover:border-stone-300",
  shadow: "hover:shadow-stone-100/50",
  panel: "border-stone-200",
  spotlight: "var(--spotlight-stone)",
};

const sky = {
  badge: "border-sky-300 bg-sky-50 text-sky-700",
  dot: "bg-sky-500",
  edge: "border-l-sky-300",
  card: "border-sky-300 hover:border-sky-400",
  shadow: "hover:shadow-sky-100/50",
  panel: "border-sky-200",
  spotlight: "var(--spotlight-sky)",
};

export const tones: Record<Status, typeof green> = {
  open: green,
  in_progress: green,
  upcoming: stone,
  completed: sky,
};

export const statusLabels: Record<Status, string> = {
  open: "Open",
  in_progress: "In Progress",
  upcoming: "Upcoming",
  completed: "Completed",
};
