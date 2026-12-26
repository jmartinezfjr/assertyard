import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { factsOf, frontmatterOf, parseSkill, STAGES, type Skill } from "../../qa-board/lib/skills";

/** The board is a tool for the analyst's computer. The live site answers 404 unless QA_BOARD turns it on. */
export const isBoardOn = (env: Partial<Record<"QA_BOARD" | "NODE_ENV", string>> = process.env) => env.QA_BOARD === "on" || env.NODE_ENV === "development";

const FOLDER = join(process.cwd(), "qa-board", "skills");
const PRODUCT = "product-";

const foldersIn = async (root: string) => (await readdir(root, { withFileTypes: true })).filter((entry) => entry.isDirectory()).map(({ name }) => name).sort();

/** Reads the files at each visit, so a new skill is on the page at once. */
export async function listSkills(root = FOLDER): Promise<Skill[]> {
  const names = (await foldersIn(root)).filter((name) => !name.startsWith(PRODUCT));
  const skills = await Promise.all(names.map(async (name) => parseSkill(name, await readFile(join(root, name, "SKILL.md"), "utf8"))));
  return skills.sort((a, b) => STAGES.indexOf(a.stage) - STAGES.indexOf(b.stage));
}

export interface ProductKnowledge {
  name: string;
  description: string;
  facts: number;
  /** The date of the fact that nobody checked for the longest time. */
  oldest: string;
}

export async function listProducts(): Promise<ProductKnowledge[]> {
  const products = (await foldersIn(FOLDER)).filter((name) => name.startsWith(PRODUCT));
  return Promise.all(
    products.map(async (folder) => {
      const read = (file: string) => readFile(join(FOLDER, folder, file), "utf8");
      const files = (await readdir(join(FOLDER, folder))).filter((file) => file.endsWith(".md") && file !== "SKILL.md");
      const facts = (await Promise.all(files.map(read))).flatMap(factsOf);
      const about = await read("SKILL.md");
      const name = /^# (.+)$/m.exec(about)?.[1] ?? folder;
      return { name, description: frontmatterOf(about).description ?? "", facts: facts.length, oldest: facts.map(({ checked }) => checked).sort()[0] ?? "" };
    }),
  );
}
