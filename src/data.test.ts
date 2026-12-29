import { describe, expect, spyOn, test } from "bun:test";
import {
  activitiesPath,
  clampRange,
  compareGoals,
  type Entry,
  fetchActivities,
  fetchActivity,
  fetchGoals,
  goalProgress,
  groupByMonth,
  groupByMonthOf,
  groupByTime,
  groupByType,
  groupByYear,
  isInPeriod,
  isInRange,
  matches,
  periodOf,
  periodStart,
  prefetch,
  rangeLabel,
  rangeOf,
  timelineFilter,
  toActivity,
  toGoal,
  topicsOf,
  yearsOf,
} from "./data";

type Row = Parameters<typeof toGoal>[0];

const row = (slug: string, change: Partial<Row> = {}): Row => ({
  slug,
  title: slug,
  description: "A test goal",
  status: "open",
  tags: null,
  activities: [],
  ...change,
});

type EntryRow = Row["activities"][number];

const entry = (full_date: string, change: Partial<EntryRow> = {}): EntryRow => ({
  id: full_date,
  title: "A test activity",
  status: "completed",
  full_date,
  tags: null,
  format: null,
  ...change,
});

const mixed = toGoal(
  row("mixed", {
    tags: ["aws", "aws", "security"],
    activities: [
      entry("2026-03-31", { tags: ["ai", "ai"] }),
      entry("2024-12-31"),
      entry("2026-03-01", { status: "in_progress", format: { name: "Book" } }),
      entry("2027-01-01", { status: "upcoming" }),
    ],
  }),
);

describe("toGoal", () => {
  test("counts each status and finds the date range", () => {
    expect(mixed.counts).toEqual({ upcoming: 1, in_progress: 1, completed: 2 });
    expect(goalProgress(mixed)).toBe("2 of 4 activities completed");
    expect([mixed.firstDate, mixed.lastDate]).toEqual(["2024-12-31", "2027-01-01"]);
  });

  test("removes duplicate tags and accepts missing tags", () => {
    expect(mixed.tags).toEqual(["aws", "security"]);
    expect(toGoal(row("no-tags")).tags).toEqual([]);
  });

  test("sorts the activities by date", () => {
    expect(mixed.activities.map((activity) => activity.full_date.slice(0, 7))).toEqual([
      "2024-12",
      "2026-03",
      "2026-03",
      "2027-01",
    ]);
  });
});

test("goalProgress names the planned activities and a goal without activities", () => {
  const plan = (id: string) => entry("2026-12-10", { id, status: "upcoming" });
  expect(goalProgress(toGoal(row("plans", { activities: [plan("1"), plan("2")] })))).toBe(
    "2 activities planned",
  );
  expect(goalProgress(toGoal(row("empty")))).toBe("No activities yet");
});

test("compareGoals sorts by status, then by the newest last date", () => {
  const at = (slug: string, status: Row["status"], date?: string) =>
    toGoal(
      row(slug, {
        status,
        activities: date ? [entry(date)] : [],
      }),
    );
  const goals = [
    at("done", "completed", "2030-01-01"),
    at("open-empty", "open"),
    at("open-old", "open", "2020-01-01"),
    at("soon", "upcoming"),
    at("open-new", "open", "2026-01-01"),
  ];
  expect(goals.sort(compareGoals).map((goal) => goal.slug)).toEqual([
    "open-new",
    "open-old",
    "open-empty",
    "soon",
    "done",
  ]);
});

describe("activitiesPath", () => {
  const query = (...args: Parameters<typeof activitiesPath>) =>
    new URLSearchParams(activitiesPath(...args).split("?")[1]);

  test("applies no filter for the value all", () => {
    const params = query({ status: "all", year: "all" });
    expect(params.has("status")).toBe(false);
    expect(params.has("full_date")).toBe(false);
  });

  test("filters by goal, status and whole year, and pages by offset", () => {
    const params = query({ goal: "my-goal", status: "completed", year: 2025 }, 60);
    expect(params.get("goal.slug")).toBe("eq.my-goal");
    expect(params.get("select")).toContain("goal!inner(");
    expect(params.get("status")).toBe("eq.completed");
    expect(params.getAll("full_date")).toEqual(["gte.2025-01-01", "lte.2025-12-31"]);
    expect(params.get("offset")).toBe("60");
  });

  test("keeps a hostile slug inside its own parameter", () => {
    const params = query({ goal: "x&select=*&limit=9999" });
    expect(params.get("goal.slug")).toBe("eq.x&select=*&limit=9999");
    expect(params.get("limit")).toBe("30");
  });
});

test("each page uses its early requests and sends no request two times", async () => {
  const request = spyOn(globalThis, "fetch").mockImplementation(
    Object.assign(async () => Response.json([]), { preconnect: fetch.preconnect }),
  );
  prefetch("/timeline");
  await Promise.all([fetchGoals(), fetchActivities(timelineFilter(""))]);
  expect(request).toHaveBeenCalledTimes(2);
  prefetch("/goal/my-goal");
  await Promise.all([fetchGoals(), fetchActivities({ goal: "my-goal" })]);
  expect(request).toHaveBeenCalledTimes(4);
  request.mockRestore();
});

test("yearsOf lists each year once, newest first", () => {
  expect(yearsOf(mixed.activities)).toEqual([2027, 2026, 2024]);
});

test("matches applies the status, the type and the topic", () => {
  const found = (search: string) =>
    mixed.activities
      .filter((activity) => matches(activity, timelineFilter(search)))
      .map((activity) => activity.full_date);
  expect(found("")).toEqual(["2024-12-31", "2026-03-31"]);
  expect(found("?topic=ai")).toEqual(["2026-03-31"]);
  expect(found("?status=in_progress&type=Book")).toEqual(["2026-03-01"]);
  expect(found("?type=Webinar")).toEqual([]);
  expect(found("?year=2024")).toEqual(["2024-12-31"]);
});

const totals = (groups: { key: string; items: unknown[] }[]) =>
  groups.map(({ key, items }) => [key, items.length]);

test("groupByMonth keeps the order of the list", () => {
  const list = ["2026-03-31", "2026-03-01", "2025-12-31"].map((full_date) => ({ full_date }));
  expect(totals(groupByMonth(list))).toEqual([
    ["2026-03", 2],
    ["2025-12", 1],
  ]);
});

describe("record period", () => {
  test("accepts the last 12 months, all years or one year", () => {
    expect([periodOf(undefined), periodOf("recent"), periodOf("2024")]).toEqual([
      "all",
      "recent",
      2024,
    ]);
    expect([periodOf("24"), periodOf("0000"), periodOf("2024'")]).toEqual([null, null, null]);
  });

  test("isInPeriod accepts the dates of the period only", () => {
    const dates = ["2024-05-01", "2025-12-28", "2025-12-29", "2026-01-01"];
    const inside = (period: Parameters<typeof isInPeriod>[1]) =>
      dates.filter((full_date) => isInPeriod({ full_date }, period, "2026-12-29"));
    expect(inside("all")).toEqual(dates);
    expect(inside("recent")).toEqual(["2025-12-29", "2026-01-01"]);
    expect(inside(2024)).toEqual(["2024-05-01"]);
  });

  test("starts one year ago, also after 29 February", () => {
    expect(periodStart("recent", "2026-12-29")).toBe("2025-12-29");
    expect(periodStart("recent", "2028-02-29")).toBe("2027-03-01");
  });
});

test("the charts keep each empty month and year", () => {
  const entries = [
    { full_date: "2024-02-10" },
    { full_date: "2024-02-11" },
    { full_date: "2026-01-01" },
  ];
  expect(totals(groupByYear(entries))).toEqual([
    ["2024", 2],
    ["2025", 0],
    ["2026", 1],
  ]);
  const months = totals(groupByMonthOf(entries, 2024, "2026-12-29"));
  expect(months).toHaveLength(12);
  expect(months.slice(0, 2)).toEqual([
    ["2024-01", 0],
    ["2024-02", 2],
  ]);
  const recent = totals(groupByMonthOf(entries, "recent", "2026-12-31"));
  expect([recent[0]?.[0], recent.at(-1)?.[0]]).toEqual(["2025-12", "2026-12"]);
});

describe("report range", () => {
  const now = "2026-12-29";
  const first = "2017-01-01";

  test("stays between the first year and today, and an empty date is no limit", () => {
    expect(clampRange({ from: "", to: "" }, first, now)).toEqual({ from: first, to: now });
    expect(clampRange({ from: "0002-01-01", to: "9999-01-01" }, first, now)).toEqual({
      from: first,
      to: now,
    });
    expect(rangeOf(2025, first, now)).toEqual({ from: "2025-01-01", to: "2025-12-31" });
    expect(rangeOf(2026, first, now)).toEqual({ from: "2026-01-01", to: now });
  });

  test("includes later planned activities only when it ends today", () => {
    const later = { ...entry("2027-02-01", { status: "upcoming" }), tags: [] };
    expect(isInRange(later, { from: "2026-01-01", to: now }, now)).toBe(true);
    expect(isInRange(later, { from: "2025-01-01", to: "2025-12-31" }, now)).toBe(false);
    expect(isInRange({ ...later, status: "completed" }, { from: first, to: now }, now)).toBe(false);
  });

  test("names whole years as years and other ranges as months", () => {
    expect(rangeLabel({ from: "2026-01-01", to: now }, now)).toBe("2026");
    expect(rangeLabel({ from: "2024-01-01", to: "2025-12-31" }, now)).toBe("2024 to 2025");
    expect(rangeLabel({ from: "2024-12-29", to: now }, now)).toBe("Dec 2024 to Dec 2026");
  });

  test("the chart uses months, quarters or years, and keeps each empty one", () => {
    const entries = [{ full_date: "2024-02-10" }, { full_date: "2026-12-01" }];
    const chart = (from: string, to: string) => {
      const { unit, groups } = groupByTime(entries, { from, to });
      const sizes = groups.map(({ items }) => items.length);
      return [unit, groups.length, groups[0]?.label, groups.at(-1)?.short, sizes[0], sizes.at(-1)];
    };
    expect(chart("2024-01-01", "2024-12-31")).toEqual(["month", 12, "January 2024", "Dec", 0, 0]);
    expect(chart("2023-12-29", now)).toEqual(["quarter", 13, "Q4 2023", "Q4 26", 0, 1]);
    expect(chart(first, now)).toEqual(["year", 10, "2017", "2026", 0, 1]);
  });
});

test("a chart without activities has no year", () => {
  expect(groupByYear([])).toEqual([]);
});

test("groupByType and topicsOf put the largest group first and keep the total", () => {
  const list = [..."abbbcc"].map((name) => ({ format: { name }, tags: [name, "all"] }));
  expect(totals(groupByType([...list, { format: null, tags: [] }]))).toEqual([
    ["b", 3],
    ["c", 2],
    ["a", 1],
    ["Not set", 1],
  ]);
  expect(topicsOf(list as Entry[]).slice(0, 2)).toEqual([
    ["all", 6],
    ["b", 3],
  ]);
});

test("timelineFilter reads the address and ignores wrong values", () => {
  expect(timelineFilter("?status=upcoming&year=2024&type=E-book&topic=ai&activity=1")).toEqual({
    status: "upcoming",
    year: 2024,
    type: "E-book",
    topic: "ai",
  });
  const none = { status: "completed", year: "all", type: undefined, topic: undefined } as const;
  expect(timelineFilter("")).toEqual(none);
  expect(timelineFilter("?status=hidden&year=24)&type=")).toEqual(none);
});

test("a topic filter keeps a hostile text inside its quotes", () => {
  const path = activitiesPath({ topic: 'a"},x\\' });
  expect(new URLSearchParams(path.split("?")[1]).get("tags")).toBe('cs.{"a\\"},x\\\\"}');
});

test("a type filter keeps its text in one parameter and removes other rows", () => {
  const path = activitiesPath({ type: "R&D,or=(id.gt.0)" });
  const query = new URLSearchParams(path.split("?")[1]);
  expect(query.get("format.name")).toBe("eq.R&D,or=(id.gt.0)");
  expect(query.get("select")).toContain("format:activity_format!inner(");
  expect(query.has("or")).toBe(false);
});

test("one activity has the same fields as an activity in the list", async () => {
  const request = spyOn(globalThis, "fetch").mockImplementation(
    Object.assign(async () => Response.json([]), { preconnect: fetch.preconnect }),
  );
  await fetchActivity("1").catch(() => undefined);
  await fetchActivities({});
  const [one, many] = request.mock.calls.map(([url]) =>
    new URLSearchParams(String(url).split("?")[1]).get("select"),
  );
  request.mockRestore();
  expect(one).toBe(String(many));
});

test("toActivity removes quotation marks around a complete note only", () => {
  const notes = (text: string) =>
    toActivity({ ...entry("2021-03-08"), notes: text, references: null, goal: null }).notes;
  expect(notes('"- One\n- Two"')).toBe("- One\n- Two");
  expect(notes('"One" and "two"')).toBe('"One" and "two"');
});
