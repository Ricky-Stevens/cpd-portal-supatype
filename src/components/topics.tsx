import { Link } from "wouter";

export function Topics({ topics }: { topics: string[] }) {
  if (topics.length === 0) return null;
  return (
    <ul aria-label="Topics" className="flex flex-wrap gap-1.5">
      {topics.map((topic) => (
        <li key={topic}>
          <Link
            href={`/timeline?${new URLSearchParams({ topic })}`}
            className="flex h-7 items-center rounded-full border border-line bg-surface px-3 text-sm text-muted transition-colors hover:border-ink hover:text-ink"
          >
            {topic}
          </Link>
        </li>
      ))}
    </ul>
  );
}
