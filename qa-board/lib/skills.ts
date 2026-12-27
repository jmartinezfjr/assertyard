import { rowsOf } from "./table.ts";

/** The order of the work of a QA analyst. */
export const STAGES = ["analyse", "plan", "prepare", "test", "report", "release", "learn"] as const;
export type Stage = (typeof STAGES)[number];

export interface Skill {
  /** Name of its folder and of its command. */
  name: string;
  title: string;
  description: string;
  stage: Stage;
  useWhen: string[];
  fields: { name: string; label: string; example: string }[];
  needs: string[];
  delivers: string[];
  example: string;
}

export interface Fact {
  fact: string;
  source: string;
  checked: string;
}

const listOf = (text: string) => text.split(/\r?\n/).filter((line) => line.startsWith("- ")).map((line) => line.slice(2).trim());

export function frontmatterOf(text: string): Record<string, string> {
  const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1];
  if (!block) throw new Error("The file does not start with its description between --- lines");
  const pairs = block.split(/\r?\n/).flatMap((line) => {
    const [, key, value] = /^\s*([\w-]+):\s*(.*)$/.exec(line) ?? [];
    return key ? [[key, value!.replace(/^(["'])(.*)\1$/, "$2")]] : [];
  });
  return Object.fromEntries(pairs);
}

/** The page shows what is in the file of the skill, so the two never disagree. */
export function parseSkill(name: string, text: string): Skill {
  const { description, stage, arguments: names = "" } = frontmatterOf(text);
  const section = (title: string) => {
    const found = new RegExp(`^## ${title}\\r?\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, "m").exec(text)?.[1]?.trim();
    if (!found) throw new Error(`The skill ${name} has no section "${title}"`);
    return found;
  };
  if (!description) throw new Error(`The skill ${name} has no description`);
  if (!STAGES.includes(stage as Stage)) throw new Error(`The skill ${name} needs a stage: ${STAGES.join(", ")}`);

  const described = names ? listOf(section("Fields")) : [];
  const fields = names.split(/\s+/).filter(Boolean).map((field) => {
    const [, , label, example] = described.map((line) => /^`([\w-]+)`: (.+), for example `(.+)`$/.exec(line)).find((match) => match?.[1] === field) ?? [];
    if (!label || !example) throw new Error(`The skill ${name} does not describe the field ${field}`);
    return { name: field, label, example };
  });
  return {
    name,
    title: /^# (.+)$/m.exec(text)?.[1]?.trim() ?? name,
    description,
    stage: stage as Stage,
    useWhen: listOf(section("Use it when")),
    fields,
    needs: listOf(section("Needs")),
    delivers: listOf(section("Delivers")),
    example: section("Example"),
  };
}

const quoted = (value: string) => (/\s/.test(value) ? `"${value.replaceAll('"', "")}"` : value);

/** The text to paste in the conversation. A field with no value stays as a gap to fill in. */
export const commandOf = ({ name, fields }: Pick<Skill, "name" | "fields">, values: Record<string, string> = {}, language = "en") =>
  [
    `/qa:${name}`,
    ...fields.map((field) => (values[field.name]?.trim() ? quoted(values[field.name]!.trim()) : `<${field.name}>`)),
    // The skills are in English. Without this, a command with no other text gets an answer in English.
    ...(/^en\b/i.test(language) ? [] : [`--language ${language}`]),
  ].join(" ");

/** Windows copies a path between quotes. */
export const folderOf = (typed: string) => typed.trim().replace(/^"(.*)"$/, "$1");
export const isFullPath = (folder: string) => /^([a-z]:[\\/]|\/|~\/)/i.test(folder);

/** Opens the Claude app with the command written in a new conversation. The person reads it and sends it. */
export const claudeLink = (command: string, folder: string) => `claude://code/new?q=${encodeURIComponent(command)}&folder=${encodeURIComponent(folder)}`;

/** What is known about a product, from the tables of its files. */
export const factsOf = (markdown: string): Fact[] => rowsOf(markdown).map(([fact = "", source = "", checked = ""]) => ({ fact, source, checked }));

export function factProblems({ fact, source, checked }: Fact, today: string): string[] {
  const where = `"${fact.slice(0, 60)}"`;
  return [
    ...(source ? [] : [`${where} has no source`]),
    ...(/^\d{4}-\d{2}-\d{2}$/.test(checked) && !Number.isNaN(Date.parse(checked)) && checked <= today ? [] : [`${where} needs the date when it was checked, as 2026-12-31`]),
  ];
}
