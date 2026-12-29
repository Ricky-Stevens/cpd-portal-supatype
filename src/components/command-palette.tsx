import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import { cn } from "../lib/cn";
import { useGoals } from "../queries";
import { useStore } from "../store";
import { Dialog } from "./dialog";
import { Icon } from "./icons";

interface Item {
  title: string;
  subtitle?: string;
  href: string;
  type: "Page" | "Goal" | "Activity";
}

const pages: Item[] = [
  { title: "Goals", subtitle: "What is in progress, next and completed", href: "/", type: "Page" },
  {
    title: "Timeline",
    subtitle: "All activities and findings by month",
    href: "/timeline",
    type: "Page",
  },
  {
    title: "Stats",
    subtitle: "The numbers and a CPD report to print",
    href: "/stats",
    type: "Page",
  },
];

const close = () => useStore.setState({ paletteOpen: false });

export function CommandPalette() {
  const open = useStore((state) => state.paletteOpen);
  return (
    <Dialog
      label="Search"
      open={open}
      onClose={close}
      className="mx-auto mt-[14vh] mb-auto w-[min(40rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-line shadow-2xl"
    >
      {open && <Palette />}
    </Dialog>
  );
}

function useItems(query: string): { items: Item[]; message: string } {
  const { data: goals, isPending } = useGoals();
  const items = useMemo(
    () => [
      ...pages,
      ...(goals ?? []).map(
        (goal): Item => ({
          title: goal.title,
          subtitle: goal.description,
          href: `/goal/${goal.slug}`,
          type: "Goal",
        }),
      ),
      ...(goals ?? [])
        .flatMap((goal) => goal.activities.map((activity) => ({ goal, activity })))
        .sort((a, b) => b.activity.full_date.localeCompare(a.activity.full_date))
        .map(
          ({ goal, activity }): Item => ({
            title: activity.title,
            subtitle: goal.title,
            href: `/goal/${goal.slug}?activity=${activity.id}`,
            type: "Activity",
          }),
        ),
    ],
    [goals],
  );
  const found = useMemo(() => {
    const text = query.trim().toLowerCase();
    if (!text) return items.slice(0, 10);
    const rank = ({ title, subtitle }: Item) => {
      const name = ` ${title.toLowerCase()}`;
      if (name.includes(` ${text}`)) return 0;
      if (name.includes(text)) return 1;
      return subtitle?.toLowerCase().includes(text) ? 2 : 3;
    };
    return items
      .filter((item) => rank(item) < 3)
      .sort((a, b) => rank(a) - rank(b))
      .slice(0, 20);
  }, [query, items]);

  if (isPending) return { items: found, message: "Loading" };
  if (!goals) return { items: found, message: "The search did not load all content" };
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
    <>
      <div className="flex items-center gap-3 border-b border-line px-5">
        <Icon name="search" className="h-5 w-5 shrink-0 text-muted" />
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setSelected(0);
          }}
          onKeyDown={onKeyDown}
          placeholder="Search goals and activities"
          aria-label="Search goals and activities"
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-results"
          aria-activedescendant={items.length > 0 ? `palette-${selected}` : undefined}
          className="h-14 w-full text-base text-ink placeholder-muted outline-none"
        />
      </div>

      {items.length === 0 && <p className="px-5 py-10 text-center text-muted">{message}</p>}
      <div
        id="palette-results"
        role="listbox"
        aria-label="Results"
        className={cn("max-h-[22rem] overflow-y-auto p-2", items.length === 0 && "hidden")}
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
              "flex cursor-pointer items-center gap-4 rounded-xl px-3 py-2.5",
              index === selected && "bg-raised",
            )}
          >
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-ink">{item.title}</p>
              {item.subtitle && <p className="truncate text-sm text-muted">{item.subtitle}</p>}
            </div>
            <span className="shrink-0 text-sm text-muted">{item.type}</span>
          </div>
        ))}
      </div>
    </>
  );
}
