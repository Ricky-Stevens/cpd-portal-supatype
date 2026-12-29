interface Part {
  text: string;
  isLink: boolean;
  start: number;
}

const webLink =
  /https?:\/\/(?:\([^\s<>"()]*\)|[^\s<>"()])*(?:\([^\s<>"()]*\)|[^\s<>"().,;:!?\]'])/g;

export function splitLinks(text: string): Part[] {
  const parts: Part[] = [];
  let end = 0;
  for (const match of text.matchAll(webLink)) {
    if (match.index > end)
      parts.push({ text: text.slice(end, match.index), isLink: false, start: end });
    parts.push({ text: match[0], isLink: true, start: match.index });
    end = match.index + match[0].length;
  }
  if (end < text.length) parts.push({ text: text.slice(end), isLink: false, start: end });
  return parts;
}

const ARCHIVE = /^https?:\/\/web\.archive\.org\/web\/\d+\//;

export function shortLink(url: string): string {
  const page = url.replace(ARCHIVE, "").replace(/^https?:\/\/(www\.)?/, "");
  return ARCHIVE.test(url) ? `${page} (archived copy)` : page;
}
