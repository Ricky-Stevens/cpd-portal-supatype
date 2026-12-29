import { type CSSProperties, type KeyboardEvent, useId, useRef, useState } from "react";
import { type Entry, groupByYear } from "../data";
import { cn } from "../lib/cn";
import { rampColor, recency } from "../lib/ramp";
import { Icon, type IconName } from "./icons";

const WIDTH = 256;
const GAP = 8;
const EDGE = 16;
const HEIGHTS = { min: 180, max: 400 };
const PAGE = 8;
const TYPING_PAUSE = 700;

export interface Choice {
  value: string | undefined;
  label: string;
  count: number;
  color?: string;
}

interface Options {
  label: string;
  value: string | undefined;
  choices: readonly Choice[];
  search?: string | undefined;
}

export function startsAWord(label: string, text: string): boolean {
  return ` ${label.toLowerCase()}`.includes(` ${text.toLowerCase()}`);
}

export const yearChoices = (entries: Entry[]): Choice[] =>
  groupByYear(entries)
    .filter(({ items }) => items.length > 0)
    .reverse()
    .map(({ key, items }) => ({
      value: key,
      label: key,
      count: items.length,
      color: rampColor(recency(`${key}-07-01`)),
    }));

function place(root: HTMLElement): CSSProperties {
  const { left, right, bottom } = root.getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  const isRight = left + right > clientWidth;
  const start = isRight ? right - WIDTH : left;
  const space = clientHeight - bottom - GAP - EDGE;
  return {
    width: WIDTH,
    top: bottom + GAP + scrollY,
    left: Math.max(EDGE, Math.min(start, clientWidth - WIDTH - EDGE)),
    maxHeight: Math.max(HEIGHTS.min, Math.min(space, HEIGHTS.max)),
    transformOrigin: isRight ? "100% 0" : "0 0",
  };
}

export function Select({
  icon,
  placeholder,
  onChange,
  ...options
}: Options & {
  icon: IconName;
  placeholder: string;
  onChange: (value: string | undefined) => void;
}) {
  const { label, value, choices } = options;
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [openings, setOpenings] = useState(0);
  const [position, setPosition] = useState<CSSProperties>();
  const isSet = value !== undefined;
  const text = choices.find((choice) => isSet && choice.value === value)?.label ?? value;

  const close = () => panel.current?.hidePopover();

  return (
    <div
      ref={root}
      className={cn(
        "flex h-10 items-center rounded-full border text-sm font-medium transition-[color,background-color,border-color,scale] duration-200 has-[button:active]:scale-[0.97] print:hidden",
        isSet ? "bg-raised" : "bg-surface",
        isSet || isOpen ? "border-ink" : "border-line hover:border-edge",
      )}
    >
      <button
        ref={trigger}
        type="button"
        popoverTarget={id}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={`${label}: ${text ?? placeholder}`}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          panel.current?.showPopover();
        }}
        className={cn(
          "flex h-full items-center gap-2 rounded-full pl-3.5",
          isSet ? "pr-1" : "pr-3.5",
        )}
      >
        <Icon
          name={icon}
          className={cn("h-4 w-4 max-sm:hidden", isSet ? "text-ramp-2" : "text-muted")}
        />
        <span key={text} className={cn("max-w-44 truncate", isSet && "fade-in")}>
          {text ?? placeholder}
        </span>
        {!isSet && (
          <Icon
            name="chevronDown"
            className={cn(
              "h-3.5 w-3.5 text-muted transition-transform duration-300",
              isOpen && "-rotate-180",
            )}
          />
        )}
      </button>
      {isSet && (
        <button
          type="button"
          aria-label={`Clear: ${label}`}
          onClick={() => {
            trigger.current?.focus();
            onChange(undefined);
          }}
          className="mr-1 grid h-8 w-8 place-items-center rounded-full text-muted transition-colors hover:text-ink"
        >
          <Icon name="close" className="h-3.5 w-3.5" />
        </button>
      )}
      <div
        ref={panel}
        id={id}
        popover="auto"
        style={position}
        onBeforeToggle={({ newState }) => {
          setIsOpen(newState === "open");
          if (newState !== "open" || !root.current) return;
          setPosition(place(root.current));
          setOpenings(openings + 1);
        }}
        onToggle={({ newState, currentTarget }) => {
          if (newState !== "open") return;
          currentTarget.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" });
          const isTouch = matchMedia("(pointer: coarse)").matches;
          const target = isTouch ? "[role=listbox]" : "input, [role=listbox]";
          currentTarget.querySelector<HTMLElement>(target)?.focus({ preventScroll: true });
        }}
        className="menu flex-col overflow-hidden rounded-2xl border border-line bg-surface font-normal text-ink shadow-2xl"
      >
        {openings > 0 && (
          <Menu
            key={openings}
            {...options}
            id={`${id}list`}
            onClose={close}
            onChoose={(next) => {
              close();
              if (next !== value) onChange(next);
            }}
          />
        )}
      </div>
    </div>
  );
}

function Menu({
  id,
  label,
  value,
  choices,
  search,
  onClose,
  onChoose,
}: Options & {
  id: string;
  onClose: () => void;
  onChoose: (value: string | undefined) => void;
}) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(() =>
    Math.max(
      0,
      choices.findIndex((choice) => choice.value === value),
    ),
  );
  const list = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const found = choices.filter((choice) => startsAWord(choice.label, query.trim()));

  const move = (index: number) => {
    const next = Math.max(0, Math.min(index, found.length - 1));
    setActive(next);
    list.current?.children[next]?.scrollIntoView({ block: "nearest", behavior: "instant" });
  };

  const type = ({ key, timeStamp }: KeyboardEvent) => {
    const isNew = timeStamp - typed.current.at > TYPING_PAUSE;
    typed.current = { text: (isNew ? "" : typed.current.text) + key, at: timeStamp };
    const match = found.findIndex((choice) => startsAWord(choice.label, typed.current.text));
    if (match >= 0) move(match);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const { key, ctrlKey, metaKey } = event;
    const steps: Record<string, number> = {
      ArrowDown: active + 1,
      ArrowUp: active - 1,
      PageDown: active + PAGE,
      PageUp: active - PAGE,
      ...(!search && { Home: 0, End: found.length }),
    };
    const choice = found[active];
    if (key === "Tab") {
      onClose();
      return;
    }
    if (key in steps) move(steps[key] ?? 0);
    else if (key === "Enter" || (key === " " && !search)) choice && onChoose(choice.value);
    else if (!search && key.length === 1 && !ctrlKey && !metaKey) type(event);
    else return;
    event.preventDefault();
  };

  const row = "h-10 rounded-xl pointer-coarse:h-11";
  const activeId = found.length > 0 ? `${id}${active}` : undefined;
  return (
    <>
      {search && (
        <div className="flex shrink-0 items-center gap-2.5 border-b border-line px-4">
          <Icon name="search" className="h-4 w-4 shrink-0 text-muted" />
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder={search}
            aria-label={search}
            role="combobox"
            aria-expanded="true"
            aria-controls={id}
            aria-activedescendant={activeId}
            className="h-11 w-full text-base text-ink placeholder-muted outline-none sm:text-sm"
          />
        </div>
      )}
      <div className="scroll-slim min-h-0 overflow-y-auto overscroll-contain p-1.5">
        {found.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted">No match</p>}
        <div className="relative">
          {activeId && (
            <span
              aria-hidden="true"
              style={{ translate: `0 ${active * 100}%` }}
              className={cn(
                row,
                "absolute inset-x-0 top-0 bg-raised transition-transform duration-150 ease-out",
              )}
            />
          )}
          <div
            ref={list}
            id={id}
            role="listbox"
            aria-label={label}
            tabIndex={0}
            aria-activedescendant={activeId}
            onKeyDown={onKeyDown}
            className="relative outline-none"
          >
            {found.map((choice, index) => {
              const isChosen = choice.value === value;
              return (
                // biome-ignore lint/a11y/useKeyWithClickEvents: the list and the search input handle the keyboard
                <div
                  key={choice.value ?? "all"}
                  id={`${id}${index}`}
                  role="option"
                  tabIndex={-1}
                  aria-selected={isChosen}
                  onClick={() => onChoose(choice.value)}
                  onPointerMove={() => setActive(index)}
                  style={{ animationDelay: `${Math.min(index, PAGE) * 22}ms` }}
                  className={cn(
                    row,
                    "menu-item flex cursor-pointer scroll-my-1.5 items-center gap-3 px-2.5 text-sm transition-colors",
                    index === active || isChosen ? "text-ink" : "text-muted",
                    isChosen && "font-medium",
                  )}
                >
                  <span
                    style={{ borderColor: choice.color }}
                    className={cn(
                      "grid size-4 shrink-0 place-items-center rounded-full border-[1.5px]",
                      isChosen ? "border-ramp-2 bg-ramp-2 text-canvas" : "border-edge",
                    )}
                  >
                    {isChosen && (
                      <Icon name="check" strokeWidth={4} className="menu-check h-2.5 w-2.5" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{choice.label}</span>
                  <span className="font-normal tabular-nums text-muted">{choice.count}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
