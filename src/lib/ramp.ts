const TEN_YEARS = 3652 * 86_400_000;

export function recency(date: string, now = Date.now()): number {
  return Math.min(1, Math.max(0, 1 - (now - Date.parse(date)) / TEN_YEARS));
}

export function rampColor(position: number): string {
  const isRecent = position >= 0.5;
  const share = Math.round((isRecent ? position * 2 - 1 : position * 2) * 100);
  return isRecent
    ? `color-mix(in oklab, var(--color-ramp-2) ${share}%, var(--color-ramp-1))`
    : `color-mix(in oklab, var(--color-ramp-1) ${share}%, var(--color-ramp-0))`;
}
