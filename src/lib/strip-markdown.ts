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
