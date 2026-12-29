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

export function currentMonth(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}
