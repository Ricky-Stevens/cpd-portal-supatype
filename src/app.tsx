import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig, motion } from "motion/react";
import { lazy, type ReactNode, StrictMode, Suspense, useEffect, useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import { Route, Switch, useLocation } from "wouter";
import { DecryptedText } from "./components/decrypted-text";
import { DotGrid } from "./components/dot-grid";
import { Header } from "./components/header";
import { ErrorBoundary } from "./components/messages";
import { useMediaQuery, usePageMeta } from "./lib/hooks";
import { GoalPage } from "./pages/goal";
import { GoalsPage } from "./pages/goals";
import { NotFoundPage } from "./pages/not-found";
import { TimelinePage } from "./pages/timeline";
import { goalsMeta, type PageMeta, site, timelineMeta } from "./site";
import { useStore } from "./store";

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
      if ((event.metaKey || event.ctrlKey) && event.key === "k") {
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

function App() {
  const [path] = useLocation();
  const isDesktop = useMediaQuery("(min-width: 640px)");
  usePaletteShortcut();
  useScrollToTop(path);

  return (
    <div className="relative min-h-screen">
      {isDesktop && <DotGrid />}
      <div className="relative z-10">
        <Header />
        <main className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
          <ErrorBoundary key={path}>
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
              <Route path="/goal/:slug">
                {({ slug }) => (
                  <motion.div
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <GoalPage slug={slug} />
                  </motion.div>
                )}
              </Route>
              <Route>
                <NotFoundPage />
              </Route>
            </Switch>
          </ErrorBoundary>
        </main>
        <footer className="mt-8 border-t border-stone-100 py-6 text-center text-xs text-stone-400">
          <DecryptedText
            text={`Built by ${site.owner}`}
            from="center"
            speed={30}
            className="text-stone-400"
            encryptedClassName="text-stone-300"
          />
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
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {children}
    </motion.div>
  );
}

export function mount(root: HTMLElement) {
  createRoot(root).render(
    <StrictMode>
      <QueryClientProvider client={client}>
        <MotionConfig reducedMotion="user">
          <App />
        </MotionConfig>
      </QueryClientProvider>
    </StrictMode>,
  );
}
