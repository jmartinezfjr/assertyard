/** The skills write JSON, so each file is checked before anything uses it. No dependency: the plugin runs without npm install. */
type Kind = "text" | "text?" | "number" | "number?" | "yes?" | "texts" | "texts?" | "numbers?" | readonly string[] | { list: Shape };
export interface Shape {
  [field: string]: Kind;
}

const isText = (value: unknown) => typeof value === "string" && value.trim() !== "";
const isId = (value: unknown) => Number.isInteger(value) && (value as number) > 0;

function fits(value: unknown, kind: Exclude<Kind, { list: Shape }>): boolean {
  if (typeof kind !== "string") return kind.includes(value as string);
  if (kind.endsWith("?") && value === undefined) return true;
  if (kind === "yes?") return value === true;
  if (kind.startsWith("texts")) return Array.isArray(value) && value.every(isText);
  if (kind.startsWith("numbers")) return Array.isArray(value) && value.every(isId);
  return kind.startsWith("text") ? isText(value) : isId(value);
}

const NAMES: Record<string, string> = { text: "a text", number: "a whole number", texts: "a list of texts", numbers: "a list of whole numbers", yes: "true, or left out" };
const describe = (kind: Exclude<Kind, { list: Shape }>) => (typeof kind === "string" ? NAMES[kind.replace("?", "")]! : `one of: ${kind.join(", ")}`);

/** Everything that is wrong in the value, or an empty list. */
export function shapeProblems(value: unknown, shape: Shape, where: string): string[] {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return [`${where} must be an object`];
  const data = value as Record<string, unknown>;
  const unknown = Object.keys(data).filter((field) => !Object.hasOwn(shape, field)).map((field) => `${where}: unknown field "${field}"`);
  return Object.entries(shape).reduce((problems, [field, kind]) => {
    const found = data[field];
    if (typeof kind === "object" && "list" in kind) {
      if (!Array.isArray(found)) return [...problems, `${where}: "${field}" must be a list`];
      return [...problems, ...found.flatMap((entry, index) => shapeProblems(entry, kind.list, `${where}, ${field} ${index + 1}`))];
    }
    return fits(found, kind) ? problems : [...problems, `${where}: "${field}" must be ${describe(kind)}`];
  }, unknown);
}
