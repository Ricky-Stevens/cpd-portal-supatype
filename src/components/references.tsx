import { splitLinks } from "../lib/links";

export function References({ text }: { text: string }) {
  return splitLinks(text).map(({ text: part, isLink, start }) =>
    isLink ? (
      <a
        key={start}
        href={part}
        target="_blank"
        rel="noopener noreferrer"
        className="text-ink underline decoration-edge underline-offset-2 hover:decoration-ink"
      >
        {part}
      </a>
    ) : (
      part
    ),
  );
}
