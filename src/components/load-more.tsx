import { useEffect, useRef } from "react";
import { LoadError } from "./messages";

interface Pages {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  isFetchNextPageError: boolean;
  fetchNextPage: () => void;
}

export function nextPageLoader(pages: Pages): (() => void) | undefined {
  const isReady = pages.hasNextPage && !pages.isFetchingNextPage && !pages.isFetchNextPageError;
  return isReady ? pages.fetchNextPage : undefined;
}

export function LoadMore({ pages }: { pages: Pages }) {
  const ref = useRef<HTMLDivElement>(null);
  const loadMore = nextPageLoader(pages);

  useEffect(() => {
    if (!ref.current || !loadMore) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) loadMore();
      },
      { rootMargin: "200px" },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [loadMore]);

  if (pages.isFetchNextPageError) return <LoadError onRetry={pages.fetchNextPage} />;
  return (
    <>
      <div ref={ref} className="h-1" />
      {pages.isFetchingNextPage && (
        <div className="flex justify-center py-6">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
        </div>
      )}
    </>
  );
}
