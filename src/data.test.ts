import { describe, expect, spyOn, test } from "bun:test";
import {
  type Activity,
  activitiesPath,
  activityYears,
  compareGoals,
  countByMonth,
  fetchActivities,
  fetchGoals,
  groupByMonth,
  prefetch,
  toGoal,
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

const mixed = toGoal(
  row("mixed", {
    tags: ["aws", "aws", "security"],
    activities: [
      { status: "completed", full_date: "2026-03-31" },
      { status: "completed", full_date: "2024-12-31" },
      { status: "in_progress", full_date: "2026-03-01" },
      { status: "upcoming", full_date: "2027-01-01" },
    ],
  }),
);

describe("toGoal", () => {
  test("counts each status and finds the date range", () => {
    expect(mixed.counts).toEqual({ upcoming: 1, in_progress: 1, completed: 2 });
    expect(mixed.percent).toBe(50);
    expect([mixed.firstDate, mixed.lastDate]).toEqual(["2024-12-31", "2027-01-01"]);
  });

  test("removes duplicate tags and accepts missing tags", () => {
    expect(mixed.tags).toEqual(["aws", "security"]);
    expect(toGoal(row("no-tags")).tags).toEqual([]);
  });

  test("gives 0 percent for a goal without activities", () => {
    expect(toGoal(row("empty")).percent).toBe(0);
  });
});

test("compareGoals sorts by status, then by the newest last date", () => {
  const at = (slug: string, status: Row["status"], date?: string) =>
    toGoal(
      row(slug, { status, activities: date ? [{ status: "completed", full_date: date }] : [] }),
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
  await Promise.all([fetchGoals(), fetchActivities({ status: "all", year: "all" })]);
  expect(request).toHaveBeenCalledTimes(2);
  prefetch("/goal/my-goal");
  await Promise.all([fetchGoals(), fetchActivities({ goal: "my-goal" })]);
  expect(request).toHaveBeenCalledTimes(4);
  request.mockRestore();
});

test("activityYears lists each year once, newest first", () => {
  expect(activityYears([mixed, toGoal(row("empty"))])).toEqual([2027, 2026, 2024]);
});

test("countByMonth counts all activities of a month with the selected status", () => {
  expect(countByMonth([mixed], "all").get("2026-03")).toBe(2);
  expect(countByMonth([mixed], "completed").get("2026-03")).toBe(1);
  expect(countByMonth([mixed], "completed").has("2027-01")).toBe(false);
});

test("groupByMonth keeps the order of the list", () => {
  const list = ["2026-03-31", "2026-03-01", "2025-12-31"].map(
    (full_date) => ({ full_date }) as Activity,
  );
  expect(groupByMonth(list).map(([month, items]) => [month, items.length])).toEqual([
    ["2026-03", 2],
    ["2025-12", 1],
  ]);
});
