import type { Entry, Group, Year } from "../data";
import { groupByMonthOf } from "../data";
import { cn } from "../lib/cn";
import { rampColor, recency } from "../lib/ramp";

export function Ribbon({
  years,
  year,
  onSelect,
}: {
  years: Group<Entry>[];
  year: Year;
  onSelect: (year: Year) => void;
}) {
  const months = years.map((group) => groupByMonthOf(group.items, Number(group.key), ""));
  const highest = Math.max(1, ...months.flat().map((month) => month.items.length));
  return (
    <fieldset className="flex min-w-0 sm:gap-2 print:hidden">
      <legend className="sr-only">Show one year</legend>
      {years.map((group, index) => {
        const isActive = group.key === String(year);
        return (
          <button
            key={group.key}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelect(isActive ? "all" : Number(group.key))}
            className={cn(
              "group min-w-0 flex-1 rounded-lg pt-2 pb-1 transition-colors hover:bg-raised",
              isActive && "bg-raised",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "flex h-20 items-end gap-px border-b border-line px-px transition-opacity group-hover:opacity-100 sm:h-24 sm:gap-0.5 sm:px-1.5",
                year !== "all" && !isActive && "opacity-35",
              )}
            >
              {months[index]?.map((month) => (
                <span
                  key={month.key}
                  className="flex-1 rounded-t-[2px]"
                  style={{
                    height: month.items.length
                      ? `max(3px, ${(month.items.length / highest) * 100}%)`
                      : 0,
                    background: rampColor(recency(`${month.key}-15`)),
                  }}
                />
              ))}
            </span>
            <span className="mt-1.5 block text-[11px] tracking-tight text-muted sm:text-sm">
              {group.label}
            </span>
            <span className="block text-sm font-semibold tabular-nums text-ink sm:text-base">
              {group.items.length}
            </span>
          </button>
        );
      })}
    </fieldset>
  );
}
