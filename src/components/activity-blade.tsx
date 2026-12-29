import { AnimatePresence, motion } from "motion/react";
import { lazy, type ReactNode, Suspense, useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import type { Activity } from "../data";
import { formatDate } from "../lib/dates";
import { useActivity } from "../queries";
import { useStore } from "../store";
import { FormatBadge, StatusBadge } from "./badges";
import { Dialog } from "./dialog";
import { Icon, type IconName } from "./icons";

const Markdown = lazy(() => import("./markdown").then((m) => ({ default: m.Markdown })));

interface BladeProps {
  activities: Activity[];
  loadMore: (() => void) | undefined;
}

export function ActivityBlade({ activities, loadMore }: BladeProps) {
  const [path, navigate] = useLocation();
  const id = new URLSearchParams(useSearch()).get("activity");
  const index = activities.findIndex((activity) => activity.id === id);
  const { data } = useActivity(index < 0 ? id : null);
  const activity = activities[index] ?? data;

  useEffect(() => {
    if (index >= 0 && index === activities.length - 1) loadMore?.();
  }, [index, activities, loadMore]);

  const close = () => {
    if (history.state?.openedHere) history.back();
    else navigate(path, { replace: true });
  };
  const stepTo = (target: Activity | undefined) =>
    target && (() => navigate(`?activity=${target.id}`, { replace: true, state: history.state }));

  return (
    <AnimatePresence>
      {activity && (
        <Dialog key="blade" label={activity.title} onClose={close}>
          <Panel
            activity={activity}
            onClose={close}
            onPrevious={index > 0 ? stepTo(activities[index - 1]) : undefined}
            onNext={index >= 0 ? stepTo(activities[index + 1]) : undefined}
          />
        </Dialog>
      )}
    </AnimatePresence>
  );
}

interface PanelProps {
  activity: Activity;
  onClose: () => void;
  onPrevious: (() => void) | undefined;
  onNext: (() => void) | undefined;
}

function Panel({ activity, onClose, onPrevious, onNext }: PanelProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (useStore.getState().paletteOpen) return;
      if (event.key === "ArrowLeft") onPrevious?.();
      if (event.key === "ArrowRight") onNext?.();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onPrevious, onNext]);

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 bg-black/20 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <motion.div
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", stiffness: 400, damping: 35 }}
        className="fixed top-0 right-0 flex h-full w-1/2 min-w-[300px] flex-col border-l border-stone-200 bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-stone-100 px-6 py-4">
          <div className="flex items-center gap-2">
            {onPrevious && (
              <PanelButton icon="chevronLeft" label="Previous activity" onClick={onPrevious} />
            )}
            {onNext && <PanelButton icon="chevronRight" label="Next activity" onClick={onNext} />}
          </div>
          <PanelButton icon="close" label="Close" onClick={onClose} size="h-5 w-5" />
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={activity.status} />
            <FormatBadge format={activity.format} />
          </div>
          <h2 className="mt-4 text-xl font-bold text-stone-900">{activity.title}</h2>
          {activity.goal && (
            <p className="mt-1 text-sm font-medium text-amber-600">{activity.goal.title}</p>
          )}
          <p className="mt-2 text-sm text-stone-400">{formatDate(activity.full_date)}</p>

          {activity.notes && (
            <Section title="Notes">
              <div className="prose prose-sm prose-stone dark:prose-invert mt-2 max-w-none">
                <Suspense>
                  <Markdown>{activity.notes}</Markdown>
                </Suspense>
              </div>
            </Section>
          )}
          {activity.references && (
            <Section title="References">
              <p className="mt-2 whitespace-pre-wrap wrap-anywhere text-sm leading-relaxed text-stone-600">
                {activity.references}
              </p>
            </Section>
          )}
          {!activity.notes && !activity.references && (
            <p className="mt-8 text-center text-sm text-stone-300">
              No additional details recorded
            </p>
          )}
        </div>

        <div className="border-t border-stone-100 px-6 py-3">
          <div className="flex items-center justify-center gap-4 text-[11px] text-stone-400">
            <span>
              <Key>←</Key> <Key>→</Key> navigate
            </span>
            <span>
              <Key>esc</Key> close
            </span>
          </div>
        </div>
      </motion.div>
    </>
  );
}

function PanelButton({
  icon,
  label,
  onClick,
  size = "h-4 w-4",
}: {
  icon: IconName;
  label: string;
  onClick: () => void;
  size?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="rounded-lg p-1.5 text-stone-400 transition hover:bg-stone-100 hover:text-stone-600"
    >
      <Icon name={icon} className={size} />
    </button>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-6">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400">{title}</h3>
      {children}
    </div>
  );
}

function Key({ children }: { children: string }) {
  return (
    <kbd className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-stone-500">{children}</kbd>
  );
}
