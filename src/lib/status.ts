import type { ActivityStatus, GoalStatus } from "../data";

export const statusLabels: Record<GoalStatus | ActivityStatus, string> = {
  open: "Open",
  in_progress: "In progress",
  upcoming: "Planned",
  completed: "Completed",
};
