import type { ActivityStatus, GoalStatus } from "../data";

export const goalLabels: Record<GoalStatus, string> = {
  open: "Working on now",
  upcoming: "Up next",
  completed: "Completed",
};

export const statusLabels: Record<ActivityStatus, string> = {
  in_progress: "In progress",
  upcoming: "Planned",
  completed: "Completed",
};
