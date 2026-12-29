import type { Database } from "../types/database";
import { formatMonth, formatSpan, yearsBefore } from "./lib/dates";

type Tables = Database["public"]["Tables"];
type GoalRow = Tables["goal"]["Row"];
type ActivityRow = Tables["activity"]["Row"];
type FormatRow = Tables["activity_format"]["Row"];

export type GoalStatus = GoalRow["status"];
export type ActivityStatus = ActivityRow["status"];
export type Year = number | "all";

type EntryResult = Pick<ActivityRow, "id" | "title" | "status" | "full_date" | "tags"> & {
  format: Pick<FormatRow, "name"> | null;
};

export interface Entry extends Omit<EntryResult, "tags"> {
  tags: string[];
}

type GoalResult = Pick<GoalRow, "slug" | "title" | "description" | "status" | "tags"> & {
  activities: EntryResult[];
};

export interface Goal extends Omit<GoalResult, "tags" | "activities"> {
  tags: string[];
  activities: Entry[];
  counts: Record<ActivityStatus, number>;
  firstDate: string | undefined;
  lastDate: string | undefined;
}

type ActivityResult = Pick<
  ActivityRow,
  "id" | "title" | "full_date" | "status" | "notes" | "references" | "tags"
> & {
  goal: Pick<GoalRow, "slug" | "title"> | null;
  format: Pick<FormatRow, "name"> | null;
};

export interface Activity extends Omit<ActivityResult, "tags"> {
  tags: string[];
}

export interface ActivityFilter {
  goal?: string;
  status?: ActivityStatus | "all";
  year?: Year;
  type?: string | undefined;
  topic?: string | undefined;
}

const activityStatuses: ActivityStatus[] = ["completed", "upcoming", "in_progress"];

export interface TimelineFilter {
  status: ActivityStatus;
  year: Year;
  type: string | undefined;
  topic: string | undefined;
}

export function timelineFilter(search: string): TimelineFilter {
  const params = new URLSearchParams(search);
  const year = periodOf(params.get("year") ?? undefined);
  return {
    status: activityStatuses.find((status) => status === params.get("status")) ?? "completed",
    year: typeof year === "number" ? year : "all",
    type: params.get("type") || undefined,
    topic: params.get("topic") || undefined,
  };
}

export const PAGE_SIZE = 30;
const MAX_ROWS = 1000;

const env = import.meta.env;
const origin = typeof window === "undefined" ? env.VITE_SUPATYPE_URL : "";

const goalsPath = `goal?${new URLSearchParams({
  select:
    "slug,title,description,status,tags,activities:activity(id,title,status,full_date,tags,format:activity_format(name))",
  order: "created_at,id",
})}`;

const activityFields = "id,title,full_date,status,notes,references,tags";

export function activitiesPath(filter: ActivityFilter, offset = 0, limit = PAGE_SIZE): string {
  const query = new URLSearchParams({
    select: [
      activityFields,
      `format:activity_format${filter.type ? "!inner" : ""}(name)`,
      `goal${filter.goal ? "!inner" : ""}(slug,title)`,
    ].join(),
    order: "full_date.desc,created_at.desc,id",
    offset: String(offset),
    limit: String(limit),
  });
  if (filter.goal) query.set("goal.slug", `eq.${filter.goal}`);
  if (filter.type) query.set("format.name", `eq.${filter.type}`);
  if (filter.topic) query.set("tags", `cs.{"${filter.topic.replace(/[\\"]/g, "\\$&")}"}`);
  if (filter.status && filter.status !== "all") query.set("status", `eq.${filter.status}`);
  if (filter.year && filter.year !== "all") {
    query.append("full_date", `gte.${filter.year}-01-01`);
    query.append("full_date", `lte.${filter.year}-12-31`);
  }
  return `activity?${query}`;
}

async function load(path: string): Promise<unknown> {
  const response = await fetch(`${origin}/rest/v1/${path}`, {
    headers: { apikey: env.VITE_SUPATYPE_ANON_KEY },
  });
  if (!response.ok) throw new Error(`The API returned ${response.status}`);
  return response.json();
}

const early = new Map<string, Promise<unknown>>();

export function prefetch(pathname: string, search = ""): void {
  const goal = /^\/goal\/([^/]+)\/?$/.exec(pathname)?.[1];
  const paths = [goalsPath];
  if (goal) paths.push(activitiesPath({ goal }));
  if (/^\/timeline\/?$/.test(pathname)) paths.push(activitiesPath(timelineFilter(search)));
  for (const path of paths) {
    const request = load(path);
    // The query that uses this request reports the error.
    request.catch(() => undefined);
    early.set(path, request);
  }
}

async function get<T>(path: string): Promise<T> {
  const request = early.get(path) ?? load(path);
  early.delete(path);
  // The generated schema types describe the response of each path.
  return (await request) as T;
}

const unique = (tags: string[] | null) => [...new Set(tags)];

export function toGoal(row: GoalResult): Goal {
  const counts = { upcoming: 0, in_progress: 0, completed: 0 };
  for (const activity of row.activities) counts[activity.status]++;
  const activities = row.activities
    .map((activity) => ({ ...activity, tags: unique(activity.tags) }))
    .sort((a, b) => a.full_date.localeCompare(b.full_date));
  return {
    ...row,
    tags: unique(row.tags),
    activities,
    counts,
    firstDate: activities[0]?.full_date,
    lastDate: activities.at(-1)?.full_date,
  };
}

export function goalProgress({ counts, activities }: Goal): string {
  const total = activityCount(activities.length);
  if (activities.length === 0) return "No activities yet";
  if (counts.completed === 0) return `${total} planned`;
  return counts.completed < activities.length ? `${counts.completed} of ${total} completed` : total;
}

export const activityCount = (count: number): string =>
  `${count} ${count === 1 ? "activity" : "activities"}`;

const statusOrder: Record<GoalStatus, number> = { open: 0, upcoming: 1, completed: 2 };

export function compareGoals(a: Goal, b: Goal): number {
  return (
    statusOrder[a.status] - statusOrder[b.status] ||
    (b.lastDate ?? "").localeCompare(a.lastDate ?? "")
  );
}

export async function fetchGoals(): Promise<Goal[]> {
  const rows = await get<GoalResult[]>(goalsPath);
  return rows.map(toGoal).sort(compareGoals);
}

export const toActivity = (row: ActivityResult): Activity => ({
  ...row,
  notes: row.notes?.replace(/^\s*"([^"]*)"\s*$/, "$1") ?? null,
  tags: unique(row.tags),
});

export async function fetchActivities(
  filter: ActivityFilter,
  offset?: number,
  limit?: number,
): Promise<Activity[]> {
  const rows = await get<ActivityResult[]>(activitiesPath(filter, offset, limit));
  return rows.map(toActivity);
}

export async function fetchAllActivities(): Promise<Activity[]> {
  const all: Activity[] = [];
  let page: Activity[];
  do {
    page = await fetchActivities({}, all.length, MAX_ROWS);
    all.push(...page);
  } while (page.length > 0);
  return all;
}

export async function fetchActivity(id: string): Promise<Activity | null> {
  const query = new URLSearchParams({
    select: `${activityFields},format:activity_format(name),goal(slug,title)`,
    id: `eq.${id}`,
  });
  const [row] = await get<ActivityResult[]>(`activity?${query}`);
  return row ? toActivity(row) : null;
}

type Dated = Pick<ActivityRow, "full_date">;

export function yearsOf(activities: Dated[]): number[] {
  const years = activities.map((activity) => Number(activity.full_date.slice(0, 4)));
  return [...new Set(years)].sort((a, b) => b - a);
}

export function matches(entry: Entry, { status, year, type, topic }: TimelineFilter): boolean {
  return (
    entry.status === status &&
    (year === "all" || entry.full_date.startsWith(String(year))) &&
    (!type || entry.format?.name === type) &&
    (!topic || entry.tags.includes(topic))
  );
}

export interface Group<T> {
  key: string;
  label: string;
  short: string;
  items: T[];
}

function groupInto<T extends Dated>(groups: Group<T>[], activities: T[]): Group<T>[] {
  const byKey = new Map(groups.map((group) => [group.key, group]));
  for (const activity of activities) {
    byKey.get(activity.full_date.slice(0, groups[0]?.key.length))?.items.push(activity);
  }
  return groups;
}

export function groupByMonth<T extends Dated>(activities: T[]): Group<T>[] {
  const months = [...new Set(activities.map((activity) => activity.full_date.slice(0, 7)))];
  return groupInto(months.map(monthGroup<T>), activities);
}

function monthGroup<T>(key: string): Group<T> {
  const label = formatMonth(key);
  return { key, label, short: label.slice(0, 3), items: [] };
}

export function groupByYear<T extends Dated>(activities: T[]): Group<T>[] {
  const years = yearsOf(activities);
  const last = years[0] ?? 0;
  const groups: Group<T>[] = [];
  for (let year = years.at(-1) ?? 1; year <= last; year++) {
    const key = String(year);
    groups.push({ key, label: key, short: key, items: [] });
  }
  return groupInto(groups, activities);
}

export type Period = "recent" | "all" | number;

export function periodOf(value: string | undefined): Period | null {
  if (value === undefined) return "all";
  if (value === "recent") return value;
  return /^[1-9]\d{3}$/.test(value) ? Number(value) : null;
}

export function periodStart(period: number | "recent", today: string): string {
  return period === "recent" ? yearsBefore(today, 1) : `${period}-01-01`;
}

export const isInPeriod = ({ full_date }: Dated, period: Period, today: string): boolean =>
  typeof period === "number"
    ? full_date.startsWith(String(period))
    : period === "all" || full_date >= periodStart(period, today);

export function groupByMonthOf<T extends Dated>(
  activities: T[],
  period: number | "recent",
  today: string,
): Group<T>[] {
  const last = period === "recent" ? today.slice(0, 7) : `${period}-12`;
  const groups: Group<T>[] = [];
  const month = new Date(`${periodStart(period, today).slice(0, 7)}-01`);
  for (let key = ""; key < last; month.setUTCMonth(month.getUTCMonth() + 1)) {
    key = month.toISOString().slice(0, 7);
    groups.push(monthGroup(key));
  }
  return groupInto(groups, activities);
}

export interface Range {
  from: string;
  to: string;
}

export function rangeOf(period: Period, first: string, today: string): Range {
  const from = period === "all" ? "" : periodStart(period, today);
  const to = typeof period === "number" ? `${period}-12-31` : "";
  return clampRange({ from, to }, first, today);
}

export const clampRange = ({ from, to }: Range, first: string, today: string): Range => ({
  from: from > first ? from : first,
  to: to && to < today ? to : today,
});

export const isInRange = ({ full_date, status }: Entry, { from, to }: Range, today: string) =>
  full_date >= from && (full_date <= to || (status !== "completed" && to === today));

export function rangeLabel({ from, to }: Range, today: string): string {
  const isWholeYears = from.endsWith("-01-01") && (to.endsWith("-12-31") || to === today);
  if (!isWholeYears) return formatSpan(from, to);
  const [first, last] = [from.slice(0, 4), to.slice(0, 4)];
  return first === last ? first : `${first} to ${last}`;
}

const timeUnits = [
  { unit: "month", months: 1, limit: 13 },
  { unit: "quarter", months: 3, limit: 37 },
  { unit: "year", months: 12, limit: Number.POSITIVE_INFINITY },
] as const;

type TimeUnit = (typeof timeUnits)[number]["unit"];

const monthNumber = (date: string) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1;

function timeGroup<T>(unit: TimeUnit, index: number): Group<T> {
  if (unit === "month") {
    const month = String((index % 12) + 1).padStart(2, "0");
    return monthGroup(`${Math.floor(index / 12)}-${month}`);
  }
  const year = String(unit === "year" ? index : Math.floor(index / 4));
  if (unit === "year") return { key: year, label: year, short: year, items: [] };
  const quarter = `Q${(index % 4) + 1}`;
  const label = `${quarter} ${year}`;
  return { key: label, label, short: `${quarter} ${year.slice(2)}`, items: [] };
}

export function groupByTime<T extends Dated>(
  activities: T[],
  { from, to }: Range,
): { unit: TimeUnit; groups: Group<T>[] } {
  const length = monthNumber(to) - monthNumber(from) + 1;
  const { unit, months } = timeUnits.find(({ limit }) => length <= limit) ?? timeUnits[2];
  const place = (date: string) => Math.floor(monthNumber(date) / months);
  const first = place(from);
  const groups = Array.from({ length: place(to) - first + 1 }, (_, index) =>
    timeGroup<T>(unit, first + index),
  );
  for (const activity of activities)
    groups[place(activity.full_date) - first]?.items.push(activity);
  return { unit, groups };
}

const NO_TYPE = "Not set";

export function groupByType<T extends Pick<Entry, "format">>(activities: T[]): Group<T>[] {
  const groups = new Map<string, Group<T>>();
  for (const activity of activities) {
    const key = activity.format?.name ?? NO_TYPE;
    const group = groups.get(key) ?? { key, label: key, short: key, items: [] };
    group.items.push(activity);
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => b.items.length - a.items.length);
}

export function topicsOf(activities: Pick<Entry, "tags">[]): [topic: string, count: number][] {
  const counts = new Map<string, number>();
  for (const topic of activities.flatMap((activity) => activity.tags)) {
    counts.set(topic, (counts.get(topic) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]);
}
