import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { GoalStatus } from "./data";

interface State {
  viewMode: "grid" | "rows";
  theme: "light" | "dark";
  goalStatus: GoalStatus | "all";
  paletteOpen: boolean;
}

export const useStore = create<State>()(
  persist(
    (): State => ({
      viewMode: "grid",
      theme: "light",
      goalStatus: "all",
      paletteOpen: false,
    }),
    {
      name: "cpd-ui-store",
      version: 1,
      partialize: ({ viewMode, theme }) => ({ viewMode, theme }),
    },
  ),
);
