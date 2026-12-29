import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { lazy, type ReactNode, StrictMode, Suspense, useEffect, useLayoutEffect } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { type AroundNavHandler, Route, Router, Switch, useLocation } from "wouter";
import { Background } from "./components/background";
import { Header, SocialLinks } from "./components/header";
import { ErrorBoundary } from "./components/messages";
import { usePageMeta } from "./lib/hooks";
import { GoalPage } from "./pages/goal";
import { GoalsPage } from "./pages/goals";
import { NotFoundPage } from "./pages/not-found";
import { StatsPage } from "./pages/stats";
import { TimelinePage } from "./pages/timeline";
import { goalsMeta, type PageMeta, site, timelineMeta } from "./site";
import { useStore } from "./store";
import supatypeIcon from "./supatype.svg";

const CommandPalette = lazy(() =>
  import("./components/command-palette").then((m) => ({ default: m.CommandPalette })),
);

const client = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, refetchOnWindowFocus: false, retry: 1 } },
});

let shownPath = location.pathname;
let isHistoryMove = false;
addEventListener("popstate", () => {
  isHistoryMove = location.pathname !== shownPath;
});

function usePaletteShortcut() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        useStore.setState({ paletteOpen: true });
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
}

function useScrollToTop(path: string) {
  useLayoutEffect(() => {
    if (!isHistoryMove) scrollTo({ top: 0, behavior: "instant" });
    isHistoryMove = false;
    shownPath = path;
  }, [path]);
}

const goTo: AroundNavHandler = (navigate, to, options) => {
  const isNewPage = new URL(to, location.href).pathname !== location.pathname;
  const isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!isNewPage || isStill || !document.startViewTransition) {
    navigate(to, options);
    return;
  }
  document.startViewTransition(() => flushSync(() => navigate(to, options)));
};

function App() {
  const [path] = useLocation();
  usePaletteShortcut();
  useScrollToTop(path);

  return (
    <div className="relative min-h-screen print:min-h-0">
      <Background />
      <div className="relative">
        <Header />
        <main
          tabIndex={-1}
          className="mx-auto min-h-screen max-w-[76rem] px-4 pb-20 outline-none sm:px-8 print:min-h-0 print:max-w-none print:p-0"
        >
          <ErrorBoundary key={path.replace(/^\/stats\/.*/, "/stats")}>
            <Switch>
              <Route path="/">
                <Page meta={goalsMeta}>
                  <GoalsPage />
                </Page>
              </Route>
              <Route path="/timeline">
                <Page meta={timelineMeta}>
                  <TimelinePage />
                </Page>
              </Route>
              <Route path="/goal/:slug">{({ slug }) => <GoalPage slug={slug} />}</Route>
              <Route path="/stats/:period?">{({ period }) => <StatsPage period={period} />}</Route>
              <Route>
                <NotFoundPage />
              </Route>
            </Switch>
          </ErrorBoundary>
        </main>
        <footer className="border-t border-line bg-canvas print:hidden">
          <div className="mx-auto flex max-w-[76rem] flex-wrap items-center justify-between gap-x-6 px-4 py-5 text-sm text-muted sm:px-8">
            <p>Built by {site.owner}</p>
            <a
              href="https://supatype.com"
              target="_blank"
              rel="noopener"
              className="flex h-10 items-center gap-1.5 transition-colors hover:text-ink max-sm:order-last max-sm:w-full"
            >
              Proudly built with
              <img src={supatypeIcon} width={20} height={18} alt="" className="ml-0.5" />
              <span className="font-semibold text-ink">Supatype</span>
            </a>
            <div className="-mr-2 flex">
              <SocialLinks />
            </div>
          </div>
        </footer>
      </div>
      <ErrorBoundary fallback={null}>
        <Suspense>
          <CommandPalette />
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}

function Page({ meta, children }: { meta: PageMeta; children: ReactNode }) {
  usePageMeta(meta);
  return children;
}

export function mount(root: HTMLElement) {
  createRoot(root).render(
    <StrictMode>
      <QueryClientProvider client={client}>
        <Router aroundNav={goTo}>
          <App />
        </Router>
      </QueryClientProvider>
    </StrictMode>,
  );
}
