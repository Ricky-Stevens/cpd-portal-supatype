import { type ReactNode, useCallback, useRef, useState } from "react";
import { Link } from "wouter";
import { cn } from "../lib/cn";
import { useDismiss, useSection } from "../lib/hooks";
import { useStore } from "../store";
import { useStatusFilter, useYearOptions } from "./filters";
import { Icon } from "./icons";

const pages = [
  { href: "/", label: "Goals" },
  { href: "/timeline", label: "Timeline" },
];

function useMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  return { ref, open, close, toggle: () => setOpen(!open) };
}

export function MobileNav() {
  const section = useSection();
  return (
    <div className="flex items-center gap-1.5">
      <PageMenu />
      {(section === "goals" || section === "timeline") && <FilterMenu />}
    </div>
  );
}

function PageMenu() {
  const { ref, open, close, toggle } = useMenu();
  const current = useSection() === "timeline" ? "Timeline" : "Goals";
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-100"
      >
        {current}
        <Icon
          name="chevronDown"
          strokeWidth={2.5}
          className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")}
        />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-1 w-36 rounded-xl border border-stone-200 bg-white py-1 shadow-lg">
          {pages.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              onClick={close}
              className={cn(
                "block px-4 py-2 text-sm transition-colors",
                label === current
                  ? "bg-amber-50 font-medium text-amber-700"
                  : "text-stone-600 hover:bg-stone-50",
              )}
            >
              {label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function FilterMenu() {
  const { ref, open, toggle } = useMenu();
  const isTimeline = useSection() === "timeline";
  const status = useStatusFilter();
  const year = useStore((state) => state.year);
  const years = useYearOptions();
  const isFiltered = status.isFiltered || (isTimeline && year !== "all");
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label={isFiltered ? "Filters, active" : "Filters"}
        className={cn(
          "flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors",
          isFiltered
            ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
            : "text-stone-500 hover:bg-stone-100",
        )}
      >
        <Icon name="filter" className="h-4 w-4" />
        {isFiltered && <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />}
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-1 w-56 rounded-xl border border-stone-200 bg-white p-3 shadow-lg">
          <PillGroup title="Status">
            {status.options.map(({ label, active, select }) => (
              <Pill key={label} active={active} onClick={select}>
                {label}
              </Pill>
            ))}
          </PillGroup>
          {isTimeline && (
            <PillGroup title="Year" className="mt-3">
              {years.map((option) => (
                <Pill
                  key={option}
                  active={option === year}
                  onClick={() => useStore.setState({ year: option })}
                >
                  {option === "all" ? "All" : option}
                </Pill>
              ))}
            </PillGroup>
          )}
        </div>
      )}
    </div>
  );
}

function PillGroup({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
        {title}
      </p>
      <div className="flex flex-wrap gap-1">{children}</div>
    </div>
  );
}

function Pill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-md px-2.5 py-1 text-xs font-medium transition-all",
        active
          ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
          : "bg-stone-50 text-stone-500 hover:bg-stone-100",
      )}
    >
      {children}
    </button>
  );
}
