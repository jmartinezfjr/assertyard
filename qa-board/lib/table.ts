/** Text that is safe inside one cell of a Markdown table. */
const cell = (text: string) => text.replaceAll("|", "\\|").replace(/\s*\n\s*/g, " ");

export const table = (head: string[], rows: string[][]) =>
  [head, head.map(() => "---"), ...rows.map((row) => row.map(cell))].map((row) => `| ${row.join(" | ")} |`).join("\n");

/** The cells of every row that has data, without the head of each table. */
export function rowsOf(markdown: string): string[][] {
  const lines = markdown.split(/\r?\n/).map((line) => line.trim());
  const isSeparator = (line: string | undefined) => /^\|[\s|:-]+\|$/.test(line ?? "");
  return lines
    .filter((line, index) => line.startsWith("|") && line.endsWith("|") && !isSeparator(line) && !isSeparator(lines[index + 1]))
    .map((line) => line.slice(1, -1).split(/(?<!\\)\|/).map((text) => text.trim().replaceAll("\\|", "|")));
}
