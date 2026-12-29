import { AnimatePresence, motion } from "motion/react";
import { useCallback, useMemo, useRef, useState } from "react";
import { type ActivityStatus, activityYears, type GoalStatus, type Year } from "../data";
import { cn } from "../lib/cn";
import { useDismiss, useSection } from "../lib/hooks";
import { statusLabels } from "../lib/status";
import { useGoals } from "../queries";
import { useStore } from "../store";
import { Icon, MotionIcon } from "./icons";

const goalStatuses = ["all", "open", "upcoming", "completed"] as const;
const activityStatuses = ["all", "upcoming", "in_progress", "completed"] as const;

const statusLabel = (status: GoalStatus | ActivityStatus | "all") =>
  status === "all" ? "All" : statusLabels[status];

export function useStatusFilter() {
  const isTimeline = useSection() === "timeline";
  const goalStatus = useStore((state) => state.goalStatus);
  const activityStatus = useStore((state) => state.activityStatus);
  const options = isTimeline
    ? activityStatuses.map((status) => ({
        label: statusLabel(status),
        active: status === activityStatus,
        select: () => useStore.setState({ activityStatus: status }),
      }))
    : goalStatuses.map((status) => ({
        label: statusLabel(status),
        active: status === goalStatus,
        select: () => useStore.setState({ goalStatus: status }),
      }));
  return { options, isFiltered: (isTimeline ? activityStatus : goalStatus) !== "all" };
}

export function useYearOptions(): Year[] {
  const { data: goals } = useGoals();
  return useMemo(() => ["all", ...activityYears(goals ?? [])], [goals]);
}

export function StatusFilter() {
  const { options } = useStatusFilter();
  return (
    <div className="flex gap-1 rounded-lg bg-stone-100 p-1">
      {options.map(({ label, active, select }) => (
        <button
          key={label}
          type="button"
          onClick={select}
          aria-pressed={active}
          className={cn(
            "shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-all",
            active
              ? "bg-white text-amber-700 shadow-sm ring-1 ring-stone-200/60"
              : "text-stone-400 hover:text-stone-600",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

const yearLabel = (year: Year) => (year === "all" ? "All Years" : String(year));

export function YearFilter() {
  const year = useStore((state) => state.year);
  const years = useYearOptions();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className={cn(
          "flex items-center gap-2 rounded-lg border px-3.5 py-1.5 text-sm font-medium transition-all",
          open
            ? "border-amber-300 bg-amber-50/50 text-amber-700 shadow-sm"
            : "border-stone-200 bg-white text-stone-600 hover:border-amber-300 hover:text-amber-700",
        )}
      >
        <Icon name="calendar" className="h-3.5 w-3.5 text-amber-500" />
        {yearLabel(year)}
        <MotionIcon
          name="chevronDown"
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.2, ease: "easeInOut" }}
          className="h-3.5 w-3.5 text-stone-400"
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="absolute right-0 z-50 mt-1.5 min-w-[140px] overflow-hidden rounded-xl border border-stone-200 bg-white/95 py-1 shadow-lg shadow-stone-200/50 backdrop-blur-xl"
          >
            {years.map((option, index) => (
              <motion.button
                key={option}
                type="button"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.03, duration: 0.15 }}
                onClick={() => {
                  useStore.setState({ year: option });
                  close();
                }}
                aria-pressed={option === year}
                className={cn(
                  "flex w-full items-center gap-2 px-3.5 py-2 text-left text-sm transition-colors",
                  option === year
                    ? "bg-amber-50 font-medium text-amber-700"
                    : "text-stone-600 hover:bg-stone-50 hover:text-stone-900",
                )}
              >
                <span
                  className={cn(
                    "flex h-4 w-4 items-center justify-center rounded-full border transition-all",
                    option === year ? "border-amber-400 bg-amber-400" : "border-stone-300",
                  )}
                >
                  {option === year && (
                    <MotionIcon
                      name="check"
                      strokeWidth={3}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 500, damping: 25 }}
                      className="h-2.5 w-2.5 text-white"
                    />
                  )}
                </span>
                {yearLabel(option)}
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
