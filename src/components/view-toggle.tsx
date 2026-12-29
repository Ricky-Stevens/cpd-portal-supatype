import { cn } from "../lib/cn";
import { useStore } from "../store";

const views = [
  {
    mode: "grid",
    label: "Grid view",
    icon: (
      <>
        <rect x="1" y="1" width="6" height="6" rx="1" />
        <rect x="9" y="1" width="6" height="6" rx="1" />
        <rect x="1" y="9" width="6" height="6" rx="1" />
        <rect x="9" y="9" width="6" height="6" rx="1" />
      </>
    ),
  },
  {
    mode: "rows",
    label: "List view",
    icon: (
      <>
        <rect x="1" y="2" width="14" height="2.5" rx="0.75" />
        <rect x="1" y="6.75" width="14" height="2.5" rx="0.75" />
        <rect x="1" y="11.5" width="14" height="2.5" rx="0.75" />
      </>
    ),
  },
] as const;

export function ViewToggle() {
  const viewMode = useStore((state) => state.viewMode);
  return (
    <div className="flex gap-1 rounded-lg bg-stone-100 p-1">
      {views.map(({ mode, label, icon }) => (
        <button
          key={mode}
          type="button"
          onClick={() => useStore.setState({ viewMode: mode })}
          aria-label={label}
          aria-pressed={viewMode === mode}
          className={cn(
            "rounded-md p-1.5 transition-all",
            viewMode === mode ? "bg-white shadow-sm ring-1 ring-stone-200/60" : "hover:bg-stone-50",
          )}
        >
          <svg
            className={cn(
              "h-4 w-4 transition-colors",
              viewMode === mode ? "text-amber-600" : "text-stone-400",
            )}
            viewBox="0 0 16 16"
            fill="currentColor"
            aria-hidden="true"
          >
            {icon}
          </svg>
        </button>
      ))}
    </div>
  );
}
