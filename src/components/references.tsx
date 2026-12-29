import { shortLink, splitLinks } from "../lib/links";

export function References({ text, isShort = false }: { text: string; isShort?: boolean }) {
  return splitLinks(text).map(({ text: part, isLink, start }) =>
    isLink ? (
      <a
        key={start}
        href={part}
        target="_blank"
        rel="noopener noreferrer"
        className={
          isShort
            ? "underline-offset-2 hover:underline"
            : "text-ink underline decoration-edge underline-offset-2 hover:decoration-ink"
        }
      >
        {isShort ? shortLink(part) : part}
      </a>
    ) : (
      part
    ),
  );
}
