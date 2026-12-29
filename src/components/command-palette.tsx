import { AnimatePresence, motion } from "motion/react";
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import { cn } from "../lib/cn";
import { useActivityTitles, useGoals } from "../queries";
import { useStore } from "../store";
import { Dialog } from "./dialog";
import { Icon } from "./icons";

interface Item {
  title: string;
  subtitle?: string;
  href: string;
  type: "P" | "G" | "A";
}

const pages: Item[] = [
  { title: "Home", href: "/", type: "P" },
  { title: "Goals", subtitle: "View all CPD goals", href: "/", type: "P" },
  { title: "Timeline", subtitle: "Activity timeline", href: "/timeline", type: "P" },
];

const close = () => useStore.setState({ paletteOpen: false });

export function CommandPalette() {
  const open = useStore((state) => state.paletteOpen);
  return (
    <AnimatePresence>
      {open && (
        <Dialog key="palette" label="Search" onClose={close}>
          <Palette />
        </Dialog>
      )}
    </AnimatePresence>
  );
}

function useItems(query: string): { items: Item[]; message: string } {
  const goalQuery = useGoals();
  const activityQuery = useActivityTitles();
  const goals = goalQuery.data;
  const activities = activityQuery.data;
  const items = useMemo(
    () => [
      ...pages,
      ...(goals ?? []).map(
        (goal): Item => ({
          title: goal.title,
          subtitle: goal.description.slice(0, 80),
          href: `/goal/${goal.slug}`,
          type: "G",
        }),
      ),
      ...(activities ?? []).map(
        ({ id, title, goal }): Item => ({
          title,
          subtitle: goal?.title,
          href: `/goal/${goal?.slug}?activity=${id}`,
          type: "A",
        }),
      ),
    ],
    [goals, activities],
  );
  const found = useMemo(() => {
    const text = query.trim().toLowerCase();
    if (!text) return items.slice(0, 10);
    const matches = (item: Item) =>
      item.title.toLowerCase().includes(text) || item.subtitle?.toLowerCase().includes(text);
    return items.filter(matches).slice(0, 20);
  }, [query, items]);

  const queries = [goalQuery, activityQuery];
  if (queries.some((search) => search.isPending)) return { items: found, message: "Loading" };
  if (queries.some((search) => !search.data)) {
    return { items: found, message: "The search did not load all content" };
  }
  return { items: found, message: "No results found" };
}

function Palette() {
  const [, navigate] = useLocation();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const selectedRef = useRef<HTMLDivElement>(null);
  const { items, message } = useItems(query);

  // biome-ignore lint/correctness/useExhaustiveDependencies: each new selection scrolls into view
  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [selected]);

  const choose = (item: Item) => {
    close();
    navigate(item.href);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const item = items[selected];
    if (event.key === "ArrowDown") setSelected(Math.min(selected + 1, items.length - 1));
    else if (event.key === "ArrowUp") setSelected(Math.max(selected - 1, 0));
    else if (event.key === "Enter" && item) choose(item);
    else return;
    event.preventDefault();
  };

  return (
    <div className="fixed inset-0 flex items-start justify-center pt-[20vh]">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/30 backdrop-blur-sm"
        onClick={close}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.15 }}
        className="relative z-10 w-full max-w-lg overflow-hidden rounded-xl border border-stone-200 bg-white shadow-2xl"
      >
        <div className="flex items-center border-b border-stone-200 px-4">
          <Icon name="search" className="h-5 w-5 text-stone-400" />
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSelected(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Search goals, activities..."
            aria-label="Search goals and activities"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-results"
            aria-activedescendant={items.length > 0 ? `palette-${selected}` : undefined}
            className="w-full px-3 py-4 text-sm text-stone-900 placeholder-stone-400 focus:outline-none"
          />
          <kbd className="rounded border border-stone-200 px-1.5 py-0.5 font-mono text-xs text-stone-400">
            esc
          </kbd>
        </div>

        {items.length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-stone-400">{message}</p>
        )}
        <div
          id="palette-results"
          role="listbox"
          aria-label="Results"
          className={cn("max-h-80 overflow-y-auto py-2", items.length === 0 && "hidden")}
        >
          {items.map((item, index) => (
            // biome-ignore lint/a11y/useKeyWithClickEvents: the search input handles the keyboard
            <div
              key={`${item.type}${item.title}${item.href}`}
              ref={index === selected ? selectedRef : undefined}
              id={`palette-${index}`}
              role="option"
              tabIndex={-1}
              aria-selected={index === selected}
              onClick={() => choose(item)}
              onMouseMove={() => setSelected(index)}
              className={cn(
                "flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors",
                index === selected
                  ? "bg-amber-50 text-amber-900"
                  : "text-stone-600 hover:bg-stone-50",
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded text-xs font-semibold",
                  item.type === "P" ? "bg-stone-100 text-stone-500" : "bg-amber-100 text-amber-700",
                )}
              >
                {item.type}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{item.title}</p>
                {item.subtitle && (
                  <p className="truncate text-xs text-stone-400">{item.subtitle}</p>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-4 border-t border-stone-200 px-4 py-2 text-xs text-stone-400">
          <span>
            <kbd className="font-mono">↑↓</kbd> navigate
          </span>
          <span>
            <kbd className="font-mono">↵</kbd> select
          </span>
          <span>
            <kbd className="font-mono">esc</kbd> close
          </span>
        </div>
      </motion.div>
    </div>
  );
}
