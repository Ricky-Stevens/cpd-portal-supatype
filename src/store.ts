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
      theme: "dark",
      goalStatus: "all",
      paletteOpen: false,
    }),
    {
      name: "cpd-ui",
      partialize: ({ viewMode, theme }) => ({ viewMode, theme }),
    },
  ),
);
