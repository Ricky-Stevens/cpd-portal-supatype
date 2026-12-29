import { expect, test } from "bun:test";
import { revealRanks } from "../components/decrypted-text";
import { currentMonth, formatMonth, formatRange } from "./dates";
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
  expect(stripMarkdown("Set max_connections to 2 * 3 * 4 in __work_mem__, _now_")).toBe(
    "Set max_connections to 2 * 3 * 4 in work_mem, now",
  );
});

test("revealRanks gives each letter one rank, from the start or from the centre", () => {
  expect(revealRanks(4, "start")).toEqual([0, 1, 2, 3]);
  expect(revealRanks(5, "center")).toEqual([3, 1, 0, 2, 4]);
  expect(revealRanks(6, "center").toSorted()).toEqual([0, 1, 2, 3, 4, 5]);
});
