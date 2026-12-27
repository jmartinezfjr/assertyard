import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { factsOf, frontmatterOf, parseSkill, STAGES, type Skill } from "../../qa-board/lib/skills";

/** The board is a tool for the analyst's computer. The live site answers 404 unless QA_BOARD turns it on. */
export const isBoardOn = (env: Partial<Record<"QA_BOARD" | "NODE_ENV", string>> = process.env) => env.QA_BOARD === "on" || env.NODE_ENV === "development";

/** Where the skills keep their sessions, so the person never has to type it. The live site has no folder to give. */
export const projectFolder = () => (process.env.VERCEL ? undefined : process.cwd());

const FOLDER = join(process.cwd(), "qa-board", "skills");
const PRODUCT = "product-";

const foldersIn = async (root: string) => (await readdir(root, { withFileTypes: true })).filter((entry) => entry.isDirectory()).map(({ name }) => name).sort();

/** Reads the files at each visit, so a new skill is on the page at once. */
export async function listSkills(root = FOLDER): Promise<Skill[]> {
  const names = (await foldersIn(root)).filter((name) => !name.startsWith(PRODUCT));
  const skills = await Promise.all(names.map(async (name) => parseSkill(name, await readFile(join(root, name, "SKILL.md"), "utf8"))));
  return skills.sort((a, b) => STAGES.indexOf(a.stage) - STAGES.indexOf(b.stage));
}

export interface SavedSession {
  folder: string;
  title: string;
  files: string[];
}

/** The test sessions of this computer, the newest first, with the date of its clock. A session with a broken file is left out. */
export async function listSessions(root = process.env.QA_SESSIONS ?? "qa-sessions"): Promise<SavedSession[]> {
  const names = await foldersIn(root).catch(() => []);
  const sessions = await Promise.all(
    names.map(async (name) => {
      try {
        const { product, version, startedAt } = JSON.parse(await readFile(join(root, name, "session.json"), "utf8"));
        const files = await readdir(join(root, name));
        return [{ folder: `qa-sessions/${name}`, title: `${product} ${version}, from ${new Date(startedAt).toLocaleDateString("en-CA")}`, files, startedAt: String(startedAt) }];
      } catch {
        return [];
      }
    }),
  );
  return sessions.flat().sort((a, b) => b.startedAt.localeCompare(a.startedAt)).map(({ folder, title, files }) => ({ folder, title, files }));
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
