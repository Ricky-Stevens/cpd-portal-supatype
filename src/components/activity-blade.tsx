import { Fragment, lazy, type ReactNode, Suspense, useEffect, useRef } from "react";
import { Link, useLocation, useSearch } from "wouter";
import type { Activity } from "../data";
import { formatDate } from "../lib/dates";
import { useWithParam } from "../lib/hooks";
import { useActivity } from "../queries";
import { useStore } from "../store";
import { Dialog } from "./dialog";
import { Icon, type IconName } from "./icons";
import { References } from "./references";
import { Topics } from "./topics";

const Markdown = lazy(() => import("./markdown").then((m) => ({ default: m.Markdown })));

interface BladeProps {
  activities: Activity[];
  loadMore: (() => void) | undefined;
}

export function ActivityBlade({ activities, loadMore }: BladeProps) {
  const [, navigate] = useLocation();
  const withParam = useWithParam();
  const id = new URLSearchParams(useSearch()).get("activity");
  const index = activities.findIndex((activity) => activity.id === id);
  const { data } = useActivity(index < 0 ? id : null);
  const activity = activities[index] ?? data;

  useEffect(() => {
    if (index >= 0 && index === activities.length - 1) loadMore?.();
  }, [index, activities, loadMore]);

  const close = () => {
    if (history.state?.openedHere) history.back();
    else navigate(withParam("activity", undefined), { replace: true });
  };
  const stepTo = (target: Activity | undefined) =>
    target &&
    (() => navigate(withParam("activity", target.id), { replace: true, state: history.state }));

  const last = useRef(activity);
  if (activity) last.current = activity;
  const shown = last.current;

  return (
    <Dialog
      label={shown?.title ?? "Activity"}
      open={!!activity}
      onClose={close}
      className="panel mr-0 ml-auto h-dvh w-full border-l border-line sm:w-[min(42rem,85vw)]"
    >
      {shown && (
        <Panel
          activity={shown}
          onClose={close}
          hasSteps={index >= 0 && activities.length > 1}
          onPrevious={index > 0 ? stepTo(activities[index - 1]) : undefined}
          onNext={index >= 0 ? stepTo(activities[index + 1]) : undefined}
        />
      )}
    </Dialog>
  );
}

interface PanelProps {
  activity: Activity;
  onClose: () => void;
  hasSteps: boolean;
  onPrevious: (() => void) | undefined;
  onNext: (() => void) | undefined;
}

function Panel({ activity, onClose, hasSteps, onPrevious, onNext }: PanelProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (useStore.getState().paletteOpen || !document.querySelector("dialog.panel[open]")) return;
      if (event.target instanceof Element && event.target.closest("pre, table")) return;
      if (event.key === "ArrowLeft") onPrevious?.();
      if (event.key === "ArrowRight") onNext?.();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onPrevious, onNext]);
  const isDone = activity.status === "completed";

  const facts = [
    [isDone ? "Date" : "Planned for", formatDate(activity.full_date)],
    ["Type", activity.format?.name],
  ];

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-line px-3 sm:h-16 sm:px-5">
        <div className="flex items-center gap-1">
          {hasSteps && (
            <>
              <PanelButton icon="chevronLeft" label="Previous activity" onClick={onPrevious} />
              <PanelButton icon="chevronRight" label="Next activity" onClick={onNext} />
              <span className="ml-2 hidden font-mono text-xs text-muted sm:inline">← →</span>
            </>
          )}
        </div>
        <PanelButton icon="close" label="Close" onClick={onClose} />
      </div>

      <div
        key={activity.id}
        className="fade-in flex-1 overflow-y-auto overscroll-contain px-5 py-7 sm:px-8 sm:py-9"
      >
        <h2 className="text-2xl font-semibold leading-tight tracking-tight">{activity.title}</h2>
        <dl className="mt-6 grid grid-cols-[6rem_1fr] gap-y-2 text-[15px]">
          {facts.map(
            ([name, value]) =>
              value && (
                <Fragment key={name}>
                  <dt className="text-muted">{name}</dt>
                  <dd>{value}</dd>
                </Fragment>
              ),
          )}
          {activity.goal && (
            <>
              <dt className="text-muted">Goal</dt>
              <dd>
                <Link
                  href={`/goal/${activity.goal.slug}`}
                  className="underline decoration-edge underline-offset-4 hover:decoration-ink"
                >
                  {activity.goal.title}
                </Link>
              </dd>
            </>
          )}
        </dl>
        <div className="mt-5">
          <Topics topics={activity.tags} />
        </div>

        {activity.notes && (
          <Section title="Learning notes">
            <div className="prose prose-notes max-w-none">
              <Suspense>
                <Markdown>{activity.notes}</Markdown>
              </Suspense>
            </div>
          </Section>
        )}
        {activity.references && (
          <Section title="Sources">
            <p className="whitespace-pre-wrap wrap-anywhere text-[15px] leading-relaxed text-muted">
              <References text={activity.references} />
            </p>
          </Section>
        )}
        {!activity.notes && !activity.references && (
          <p className="mt-10 text-muted">No notes and no sources recorded</p>
        )}
      </div>
    </div>
  );
}

function PanelButton({
  icon,
  label,
  onClick,
}: {
  icon: IconName;
  label: string;
  onClick: (() => void) | undefined;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-disabled={!onClick}
      className="flex h-10 w-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-raised hover:text-ink aria-disabled:pointer-events-none aria-disabled:opacity-35"
    >
      <Icon name={icon} className="h-4 w-4" />
    </button>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-9 border-t border-line pt-6">
      <h3 className="mb-3 font-semibold">{title}</h3>
      {children}
    </section>
  );
}
