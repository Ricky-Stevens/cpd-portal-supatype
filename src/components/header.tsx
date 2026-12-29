import { motion } from "motion/react";
import type { ReactNode } from "react";
import { Link } from "wouter";
import { cn } from "../lib/cn";
import { useSection } from "../lib/hooks";
import { site } from "../site";
import { useStore } from "../store";
import { DecryptedText } from "./decrypted-text";
import { StatusFilter, YearFilter } from "./filters";
import { Icon, Shape } from "./icons";
import { MobileNav } from "./mobile-nav";
import { ViewToggle } from "./view-toggle";

const iconLink = "text-stone-400 transition-colors hover:text-stone-600";

export function Header() {
  const section = useSection();
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-stone-200/40 bg-white/80 backdrop-blur-sm sm:hidden">
        <div className="mx-auto flex h-12 max-w-6xl items-center justify-between px-4">
          <h1 className="text-base font-bold text-stone-900">
            <span className="brand-gradient">CPD</span>
            <span className="ml-1 font-semibold text-stone-600">Portal</span>
          </h1>
          <div className="flex items-center gap-1.5">
            <ThemeToggle />
            <MobileNav />
          </div>
        </div>
      </header>

      <header className="hidden border-b border-stone-200/40 bg-white/55 backdrop-blur-[1px] sm:block">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-bold text-stone-900">
              <span className="brand-gradient">CPD</span>
              <span className="ml-1.5 font-semibold text-stone-600">Portal</span>
            </h1>
            <DecryptedText
              text={site.owner}
              from="start"
              speed={40}
              className="text-xs text-stone-400"
              encryptedClassName="text-xs text-stone-300"
            />
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <SocialLink href={site.github} label="GitHub" shape="github" />
            <SocialLink href={site.linkedin} label="LinkedIn" shape="linkedin" />
          </div>
        </div>
      </header>

      <div className="relative z-20 hidden border-b border-stone-200/40 bg-white/55 backdrop-blur-[1px] sm:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6">
          <nav className="flex items-center">
            <Tab href="/" active={section === "goals" || section === "goal"}>
              Goals
            </Tab>
            <Tab href="/timeline" active={section === "timeline"}>
              Timeline
            </Tab>
          </nav>
          <div className="flex items-center gap-2">
            {(section === "goals" || section === "timeline") && <StatusFilter />}
            {section === "timeline" && <YearFilter />}
            <ViewToggle />
          </div>
        </div>
      </div>
    </>
  );
}

function Tab({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative px-4 py-3 text-sm font-semibold transition-colors sm:text-base",
        active ? "text-amber-700" : "text-stone-400 hover:text-stone-600",
      )}
    >
      {children}
      {active && (
        <motion.div
          layoutId="tab-indicator"
          className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-amber-500"
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
        />
      )}
    </Link>
  );
}

function SocialLink({
  href,
  label,
  shape,
}: {
  href: string;
  label: string;
  shape: "github" | "linkedin";
}) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={iconLink}
      aria-label={label}
    >
      <Shape name={shape} className="h-5 w-5" />
    </a>
  );
}

function ThemeToggle() {
  const isDark = useStore((state) => state.theme) === "dark";
  const toggle = () => {
    document.documentElement.classList.toggle("dark", !isDark);
    useStore.setState({ theme: isDark ? "light" : "dark" });
  };
  return (
    <button
      type="button"
      onClick={toggle}
      className={iconLink}
      aria-label={isDark ? "Use the light theme" : "Use the dark theme"}
    >
      {isDark ? <Icon name="sun" className="h-5 w-5" /> : <Shape name="moon" className="h-5 w-5" />}
    </button>
  );
}
