const day = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const month = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export const formatDate = (date: string): string => day.format(new Date(date));

export const formatMonth = (key: string): string => month.format(new Date(`${key}-01`));

export function formatRange(first: string | undefined, last: string | undefined): string {
  if (!first || !last) return "";
  return first === last ? formatDate(first) : `${formatDate(first)} — ${formatDate(last)}`;
}

const shortMonth = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function formatSpan(first: string | undefined, last: string | undefined): string {
  if (!first || !last) return "";
  const [from, to] = [first, last].map((date) => shortMonth.format(new Date(date)));
  return from === to ? `${from}` : `${from} to ${to}`;
}

export function yearsBefore(date: string, years: number): string {
  const start = new Date(date);
  start.setUTCFullYear(start.getUTCFullYear() - years);
  return start.toISOString().slice(0, 10);
}

export function currentMonth(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export const today = (now = new Date()): string =>
  `${currentMonth(now)}-${String(now.getDate()).padStart(2, "0")}`;
