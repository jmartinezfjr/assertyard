import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { STAGE_ICONS, STAGE_NAMES } from "@/components/qa-board/stages";
import { isBoardOn, listProducts, listSkills } from "@/server/qa-board";
import { STAGES } from "../../../qa-board/lib/skills";

export const generateMetadata = (): Metadata => (isBoardOn() ? { title: "QA board" } : {});

/** The part of the description for a person. The rest tells the agent when to use the skill. */
const summaryOf = (description: string) => description.split(/(?<=\.) (?=Use |Load )/)[0];

export default async function BoardPage() {
  if (!isBoardOn()) notFound();
  const [skills, products] = await Promise.all([listSkills(), listProducts()]);
  return (
    <>
      <h1>QA board</h1>
      <p>
        AI skills for the work of a QA analyst. The agent reads the code, writes the plan and tests what a script can prove. The person approves what is shared and
        judges what needs eyes.
      </p>
      {STAGES.filter((stage) => skills.some((skill) => skill.stage === stage)).map((stage) => {
        const Icon = STAGE_ICONS[stage];
        return (
          <section key={stage} aria-labelledby={stage}>
            <h2 id={stage}>{STAGE_NAMES[stage]}</h2>
            <ul className="topics wide">
              {skills
                .filter((skill) => skill.stage === stage)
                .map(({ name, title, description }) => (
                  <li key={name}>
                    <Icon size={24} aria-hidden="true" />
                    <div>
                      <Link href={`/qa-board/${name}`}>{title}</Link>
                      <p>{summaryOf(description)}</p>
                    </div>
                  </li>
                ))}
            </ul>
          </section>
        );
      })}
      <h2>What the skills know</h2>
      <p>Each product has its own knowledge, and the other skills load only the one they need. Each fact has a source and the date when it was checked.</p>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>What it covers</th>
              <th className="number">Facts</th>
              <th>Oldest check</th>
            </tr>
          </thead>
          <tbody>
            {products.map(({ name, description, facts, oldest }) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>{summaryOf(description)}</td>
                <td className="number">{facts}</td>
                <td className="number">{oldest}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
