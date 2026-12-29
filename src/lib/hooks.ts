import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useLocation, useSearch } from "wouter";
import { type TimelineFilter, timelineFilter } from "../data";
import { type PageMeta, site } from "../site";
import { useStore } from "../store";

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const media = matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => matchMedia(query).matches,
    () => false,
  );
}

export function useViewMode(): "grid" | "rows" {
  const viewMode = useStore((state) => state.viewMode);
  const isMobile = useMediaQuery("(max-width: 639px)");
  return isMobile ? "rows" : viewMode;
}

export function useSection(): "goals" | "goal" | "timeline" | "record" | null {
  const [path] = useLocation();
  if (path === "/") return "goals";
  if (/^\/timeline\/?$/.test(path)) return "timeline";
  if (/^\/record(\/|$)/.test(path)) return "record";
  return path.startsWith("/goal/") ? "goal" : null;
}

export function useWithParam(): (name: string, value: string | undefined) => string {
  const [path] = useLocation();
  const search = useSearch();
  return (name, value) => {
    const params = new URLSearchParams(search);
    if (value) params.set(name, value);
    else params.delete(name);
    return params.size > 0 ? `${path}?${params}` : path;
  };
}

export function useTimelineFilter(): TimelineFilter {
  const search = useSearch();
  return useMemo(() => timelineFilter(search), [search]);
}

export function useWidth(): [
  ref: (element: HTMLElement | null) => (() => void) | undefined,
  width: number,
] {
  const [width, setWidth] = useState(0);
  const ref = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    setWidth(element.clientWidth);
    const observer = new ResizeObserver(() => setWidth(element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

function setHeadTag(selector: string, tag: "meta" | "link", attributes: Record<string, string>) {
  const element = document.head.querySelector(selector) ?? document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  if (!element.isConnected) document.head.append(element);
}

export function usePageMeta({ title, description, path, noindex = false }: PageMeta) {
  useEffect(() => {
    document.title = title;
    setHeadTag("meta[name=description]", "meta", { name: "description", content: description });
    if (noindex) document.querySelector("link[rel=canonical]")?.remove();
    else setHeadTag("link[rel=canonical]", "link", { rel: "canonical", href: site.url + path });
    setHeadTag("meta[name=robots]", "meta", {
      name: "robots",
      content: noindex ? "noindex" : "index",
    });
  }, [title, description, path, noindex]);
}
