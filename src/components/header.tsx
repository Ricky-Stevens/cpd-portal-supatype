import type { MouseEvent, ReactNode } from "react";
import { flushSync } from "react-dom";
import { Link } from "wouter";
import { cn } from "../lib/cn";
import { useSection } from "../lib/hooks";
import { site } from "../site";
import { useStore } from "../store";
import { Icon, Shape } from "./icons";

const iconButton =
  "flex h-10 w-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-raised hover:text-ink";

export function Header() {
  const section = useSection();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-xl print:hidden">
      <div className="mx-auto flex h-14 max-w-[76rem] items-center gap-1 px-4 sm:h-16 sm:gap-6 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight text-ink">
          <span aria-hidden="true" className="ramp-bar h-3 w-3 rounded-full" />
          <span className="max-sm:sr-only">CPD</span>
          <span className="hidden font-normal text-muted md:inline">{site.owner}</span>
        </Link>
        <nav aria-label="Pages" className="flex flex-1 items-center sm:gap-1">
          <Tab href="/" active={section === "goals" || section === "goal"}>
            Goals
          </Tab>
          <Tab href="/timeline" active={section === "timeline"}>
            Timeline
          </Tab>
          <Tab href="/record" active={section === "record"}>
            Record
          </Tab>
        </nav>
        <div className="-mr-2 flex items-center">
          <SearchButton />
          <ThemeToggle />
          <span className="hidden sm:flex">
            <SocialLinks />
          </span>
        </div>
      </div>
    </header>
  );
}

function Tab({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "rounded-full px-2 py-1.5 text-sm font-medium transition-colors sm:px-3.5",
        active ? "bg-raised text-ink" : "text-muted hover:text-ink",
      )}
    >
      {children}
    </Link>
  );
}

export function SocialLinks() {
  const links = [
    { href: site.github, label: "GitHub", shape: "github" },
    { href: site.linkedin, label: "LinkedIn", shape: "linkedin" },
  ] as const;
  return links
    .filter(({ href }) => href)
    .map(({ href, label, shape }) => (
      <a
        key={label}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={iconButton}
        aria-label={label}
      >
        <Shape name={shape} className="h-[18px] w-[18px]" />
      </a>
    ));
}

function SearchButton() {
  return (
    <button
      type="button"
      onClick={() => useStore.setState({ paletteOpen: true })}
      aria-keyshortcuts="Control+K Meta+K"
      className="flex h-10 w-10 items-center justify-center gap-2 rounded-full text-sm text-muted transition-colors hover:bg-raised hover:text-ink lg:mr-2 lg:h-9 lg:w-52 lg:border lg:border-line lg:bg-surface lg:px-3.5"
    >
      <Icon name="search" className="h-[18px] w-[18px] lg:h-4 lg:w-4" />
      <span className="sr-only flex-1 text-left lg:not-sr-only">Search</span>
      <kbd className="hidden font-mono text-xs lg:inline">Ctrl K</kbd>
    </button>
  );
}

function ThemeToggle() {
  const isDark = useStore((state) => state.theme) === "dark";

  const toggle = (event: MouseEvent<HTMLButtonElement>) => {
    const root = document.documentElement;
    const change = () => {
      root.classList.toggle("dark", !isDark);
      flushSync(() => useStore.setState({ theme: isDark ? "light" : "dark" }));
    };
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      change();
      return;
    }
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    root.style.setProperty("--from-x", `${left + width / 2}px`);
    root.style.setProperty("--from-y", `${top + height / 2}px`);
    root.classList.add("theme-change");
    document
      .startViewTransition(change)
      .finished.finally(() => root.classList.remove("theme-change"));
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className={iconButton}
      aria-label={isDark ? "Use the light theme" : "Use the dark theme"}
    >
      {isDark ? (
        <Icon name="sun" className="h-[18px] w-[18px]" />
      ) : (
        <Shape name="moon" className="h-[18px] w-[18px]" />
      )}
    </button>
  );
}
