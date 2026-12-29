import { type RefObject, useEffect, useSyncExternalStore } from "react";
import { useLocation } from "wouter";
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

export const useReducedMotion = () => useMediaQuery("(prefers-reduced-motion: reduce)");

export function useViewMode(): "grid" | "rows" {
  const viewMode = useStore((state) => state.viewMode);
  const isMobile = useMediaQuery("(max-width: 639px)");
  return isMobile ? "rows" : viewMode;
}

export function useSection(): "goals" | "goal" | "timeline" | null {
  const [path] = useLocation();
  if (path === "/") return "goals";
  if (/^\/timeline\/?$/.test(path)) return "timeline";
  return path.startsWith("/goal/") ? "goal" : null;
}

export function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [ref, open, close]);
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
