import { expect, test } from "bun:test";
import { nextPageLoader } from "../components/load-more";
import { currentMonth, formatMonth, formatRange, formatSpan } from "./dates";
import { layoutColumns, layoutRows, nearest } from "./dot-layout";
import { splitLinks } from "./links";
import { recency } from "./ramp";
import { stripMarkdown } from "./strip-markdown";

test("dates do not move with the time zone of the visitor", () => {
  expect(formatRange("2026-01-01", "2026-12-31")).toBe("01 Jan 2026 — 31 Dec 2026");
  expect(formatMonth("2026-01")).toBe("January 2026");
});

test("a range with one date shows the date one time", () => {
  expect(formatRange("2026-01-01", "2026-01-01")).toBe("01 Jan 2026");
  expect(formatRange(undefined, undefined)).toBe("");
});

test("currentMonth has two digits for the month", () => {
  expect(currentMonth(new Date(2026, 2, 9))).toBe("2026-03");
});

test("stripMarkdown keeps only the text", () => {
  expect(stripMarkdown("## Title\n\n- **Bold** and `code`\n- [link](https://a.example)")).toBe(
    "Title Bold and code link",
  );
  expect(
    stripMarkdown("Set max_connections to 2 * 3 in __work_mem__, _now_, for *.ts and *.js"),
  ).toBe("Set max_connections to 2 * 3 in work_mem, now, for *.ts and *.js");
});

test("the next page loads only when the list is ready and the last request did not fail", () => {
  const fetchNextPage = () => undefined;
  const ready = {
    hasNextPage: true,
    isFetchingNextPage: false,
    isFetchNextPageError: false,
    fetchNextPage,
  };
  expect(nextPageLoader(ready)).toBe(fetchNextPage);
  expect(nextPageLoader({ ...ready, hasNextPage: false })).toBeUndefined();
  expect(nextPageLoader({ ...ready, isFetchingNextPage: true })).toBeUndefined();
  expect(nextPageLoader({ ...ready, isFetchNextPageError: true })).toBeUndefined();
});

test("splitLinks finds only web links and keeps all the text", () => {
  const text = "https://a.example/x_(y)?q=1#z — Talk (see http://b.example/). javascript:alert(1)";
  const parts = splitLinks(text);
  expect(parts.map((part) => part.text).join("")).toBe(text);
  expect(parts.filter((part) => part.isLink).map((part) => part.text)).toEqual([
    "https://a.example/x_(y)?q=1#z",
    "http://b.example/",
  ]);
  expect(splitLinks("(https://c.example/Saga_(pattern)).")[1]?.text).toBe(
    "https://c.example/Saga_(pattern)",
  );
  expect(splitLinks("No link")).toEqual([{ text: "No link", isLink: false, start: 0 }]);
});

test("formatSpan shows one month one time", () => {
  expect(formatSpan("2026-01-01", "2026-01-31")).toBe("Jan 2026");
  expect(formatSpan("2025-12-31", "2026-01-31")).toBe("Dec 2025 to Jan 2026");
});

test("each layout places all the dots inside the chart without a shared place", () => {
  for (const width of [288, 358, 1152]) {
    for (const sizes of [
      [25, 0, 92],
      [238, 89, 28, 17, 12, 12, 7, 5, 2, 2, 2],
      Array(14).fill(60),
    ]) {
      for (const layout of [layoutColumns(sizes, width, 300), layoutRows(sizes, width, 300, 130)]) {
        const dots = layout.dots.flat();
        expect(layout.dots.map((group) => group.length)).toEqual(sizes);
        expect(new Set(dots.map(({ x, y }) => `${x} ${y}`)).size).toBe(dots.length);
        expect(dots.every(({ x, y }) => x > 0 && x < width && y > 0 && y < layout.height)).toBe(
          true,
        );
      }
    }
  }
});

test("columns use the same number of dots in each line, so the height shows the count", () => {
  const { dots } = layoutColumns([20, 40], 400, 300);
  const top = (index: number) => Math.min(...(dots[index] ?? []).map(({ y }) => y));
  const base = Math.max(...(dots[0] ?? []).map(({ y }) => y));
  expect(base - top(1)).toBeGreaterThan(base - top(0));
});

test("nearest finds the closest dot only inside the reach", () => {
  const dots = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
  ];
  expect(nearest(dots, { x: 8, y: 0 }, 14)).toBe(1);
  expect(nearest(dots, { x: 80, y: 0 }, 14)).toBe(-1);
});

test("recency goes from 0 for ten years ago to 1 for now", () => {
  const now = Date.parse("2026-12-29");
  expect(recency("2010-01-01", now)).toBe(0);
  expect(recency("2026-12-29", now)).toBe(1);
  expect(recency("2021-12-29", now)).toBeCloseTo(0.5, 2);
});
