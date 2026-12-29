import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ActivityStatus, GoalStatus, Year } from "./data";

interface State {
  viewMode: "grid" | "rows";
  theme: "light" | "dark";
  goalStatus: GoalStatus | "all";
  activityStatus: ActivityStatus | "all";
  year: Year;
  paletteOpen: boolean;
}

export const useStore = create<State>()(
  persist(
    (): State => ({
      viewMode: "grid",
      theme: "light",
      goalStatus: "all",
      activityStatus: "all",
      year: "all",
      paletteOpen: false,
    }),
    {
      name: "cpd-ui-store",
      version: 1,
      partialize: ({ viewMode, theme }) => ({ viewMode, theme }),
    },
  ),
);
