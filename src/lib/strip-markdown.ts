export function stripMarkdown(md: string): string {
  const safe = md.length > 10_000 ? md.slice(0, 10_000) : md;

  return safe
    .replaceAll(/```[\s\S]*?```/g, "")
    .replaceAll(/^#{1,6}\s+/gm, "")
    .replaceAll(/\*\*(.+?)\*\*/g, "$1")
    .replaceAll(/(?<!\w)\*(?!\s)(.+?)(?<!\s)\*(?!\w)/g, "$1")
    .replaceAll(/(?<!\w)__(.+?)__(?!\w)/g, "$1")
    .replaceAll(/(?<!\w)_(.+?)_(?!\w)/g, "$1")
    .replaceAll(/~~(.+?)~~/g, "$1")
    .replaceAll(/`(.+?)`/g, "$1")
    .replaceAll(/^[ \t]*[-*+]\s/gm, "")
    .replaceAll(/^[ \t]*\d+\.\s/gm, "")
    .replaceAll(/^[ \t]*>\s/gm, "")
    .replaceAll(/!\[([^\]]*)\]\(([^)]+)\)/g, "$1")
    .replaceAll(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replaceAll(/\n{2,}/g, " ")
    .replaceAll("\n", " ")
    .trim();
}

export function finding(notes: string | null): string | undefined {
  const [, lead] = /^\s*(?:[-*]\s+)?\*\*(.+?)\*\*/s.exec(notes ?? "") ?? [];
  return lead && stripMarkdown(lead);
}

const SUMMARY_LENGTH = 280;

const closed = (line: string) => (/[.!?:;,]$/.test(line) ? line : `${line}.`);

export function shorten(text: string): string {
  if (text.length <= SUMMARY_LENGTH) return text;
  const [sentences] = /^.*[.!?](?=\s)/s.exec(text.slice(0, SUMMARY_LENGTH)) ?? [];
  const [firstSentence] = /^.*?[.!?](?=\s)/s.exec(text) ?? [];
  return sentences ?? firstSentence ?? text;
}

export function summary(notes: string): string {
  const find = finding(notes);
  if (find) return closed(find);
  return shorten(notes.split("\n").map(stripMarkdown).filter(Boolean).map(closed).join(" "));
}
