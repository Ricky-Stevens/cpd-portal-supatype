import { useStore } from "../store";
import { Shape } from "./icons";
import { Segmented } from "./segmented";

const views = [
  { mode: "grid", label: "Cards", shape: "grid" },
  { mode: "rows", label: "List", shape: "rows" },
] as const;

export function ViewToggle() {
  const viewMode = useStore((state) => state.viewMode);
  return (
    <div className="hidden sm:block">
      <Segmented
        label="View"
        options={views.map(({ mode, label, shape }) => ({
          label,
          active: mode === viewMode,
          select: () => useStore.setState({ viewMode: mode }),
          content: <Shape name={shape} className="h-4 w-4" />,
        }))}
      />
    </div>
  );
}
