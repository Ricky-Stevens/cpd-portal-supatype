import type { Database } from "../types/database";

type Tables = Database["public"]["Tables"];
type GoalRow = Tables["goal"]["Row"];
type ActivityRow = Tables["activity"]["Row"];
type FormatRow = Tables["activity_format"]["Row"];

export type GoalStatus = GoalRow["status"];
export type ActivityStatus = ActivityRow["status"];
export type Year = number | "all";

type GoalResult = Pick<GoalRow, "slug" | "title" | "description" | "status" | "tags"> & {
  activities: Pick<ActivityRow, "status" | "full_date">[];
};

export interface Goal extends Omit<GoalResult, "tags"> {
  tags: string[];
  counts: Record<ActivityStatus, number>;
  percent: number;
  firstDate: string | undefined;
  lastDate: string | undefined;
}

type ActivityResult = Pick<
  ActivityRow,
  "id" | "title" | "full_date" | "status" | "notes" | "references" | "tags"
> & {
  goal: Pick<GoalRow, "slug" | "title"> | null;
  format: Pick<FormatRow, "name" | "color"> | null;
};

export interface Activity extends Omit<ActivityResult, "tags"> {
  tags: string[];
}

export type ActivityTitle = Pick<ActivityRow, "id" | "title"> & {
  goal: Pick<GoalRow, "slug" | "title"> | null;
};

export interface ActivityFilter {
  goal?: string;
  status?: ActivityStatus | "all";
  year?: Year;
}

export const PAGE_SIZE = 30;

const env = import.meta.env;
const origin = typeof window === "undefined" ? env.VITE_SUPATYPE_URL : "";

const goalsPath = `goal?${new URLSearchParams({
  select: "slug,title,description,status,tags,activities:activity(status,full_date)",
  order: "created_at,id",
})}`;

const activityFields =
  "id,title,full_date,status,notes,references,tags,format:activity_format(name,color)";

export function activitiesPath(filter: ActivityFilter, offset = 0, limit = PAGE_SIZE): string {
  const query = new URLSearchParams({
    select: `${activityFields},${filter.goal ? "goal!inner" : "goal"}(slug,title)`,
    order: "full_date.desc,created_at.desc,id",
    offset: String(offset),
    limit: String(limit),
  });
  if (filter.goal) query.set("goal.slug", `eq.${filter.goal}`);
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

export function prefetch(pathname: string): void {
  const goal = /^\/goal\/([^/]+)\/?$/.exec(pathname)?.[1];
  const paths = [goalsPath];
  if (goal) paths.push(activitiesPath({ goal }));
  if (/^\/timeline\/?$/.test(pathname)) paths.push(activitiesPath({}));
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
  const dates = row.activities.map((activity) => activity.full_date).sort();
  return {
    ...row,
    tags: unique(row.tags),
    counts,
    percent: Math.round((counts.completed / (row.activities.length || 1)) * 100),
    firstDate: dates[0],
    lastDate: dates.at(-1),
  };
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

const toActivity = (row: ActivityResult): Activity => ({ ...row, tags: unique(row.tags) });

export async function fetchActivities(
  filter: ActivityFilter,
  offset?: number,
  limit?: number,
): Promise<Activity[]> {
  const rows = await get<ActivityResult[]>(activitiesPath(filter, offset, limit));
  return rows.map(toActivity);
}

export async function fetchActivity(id: string): Promise<Activity | null> {
  const query = new URLSearchParams({
    select: `${activityFields},goal(slug,title)`,
    id: `eq.${id}`,
  });
  const [row] = await get<ActivityResult[]>(`activity?${query}`);
  return row ? toActivity(row) : null;
}

export function fetchActivityTitles(): Promise<ActivityTitle[]> {
  const query = new URLSearchParams({
    select: "id,title,goal(slug,title)",
    order: "full_date.desc,created_at.desc,id",
  });
  return get(`activity?${query}`);
}

export function activityYears(goals: Goal[]): number[] {
  const years = goals.flatMap((goal) =>
    goal.activities.map((a) => Number(a.full_date.slice(0, 4))),
  );
  return [...new Set(years)].sort((a, b) => b - a);
}

const monthOf = (activity: { full_date: string }) => activity.full_date.slice(0, 7);

export function countByMonth(goals: Goal[], status: ActivityStatus | "all"): Map<string, number> {
  const counts = new Map<string, number>();
  for (const activity of goals.flatMap((goal) => goal.activities)) {
    if (status !== "all" && activity.status !== status) continue;
    const month = monthOf(activity);
    counts.set(month, (counts.get(month) ?? 0) + 1);
  }
  return counts;
}

export function groupByMonth(activities: Activity[]): [month: string, activities: Activity[]][] {
  return [...Map.groupBy(activities, monthOf)];
}
