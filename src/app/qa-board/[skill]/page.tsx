import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CommandBuilder } from "@/components/qa-board/command-builder";
import { isBoardOn, listSkills } from "@/server/qa-board";

type Props = { params: Promise<{ skill: string }> };

const findSkill = async ({ params }: Props) => {
  if (!isBoardOn()) notFound();
  const { skill: name } = await params;
  return (await listSkills()).find((skill) => skill.name === name) ?? notFound();
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  return { title: (await findSkill(props)).title };
}

const Items = ({ title, items }: { title: string; items: string[] }) => (
  <section>
    <h2>{title}</h2>
    <ul>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  </section>
);

export default async function SkillPage(props: Props) {
  const skill = await findSkill(props);
  return (
    <>
      <h1>{skill.title}</h1>
      <Items title="Use it when" items={skill.useWhen} />
      <h2>Command</h2>
      <p>
        Fill in the fields and open the skill in your Claude app. It starts a new conversation with the command written, and you send it. You can open several skills, and
        they run at the same time.
      </p>
      <CommandBuilder skill={{ name: skill.name, fields: skill.fields }} />
      <p>
        The first time, install the skills. Send this in Claude Code: <code>/plugin install qa --marketplace jmartinezfjr/assertyard</code>
      </p>
      <div className="sides">
        <Items title="What it needs" items={skill.needs} />
        <Items title="What it delivers" items={skill.delivers} />
      </div>
      <h2>A real example</h2>
      {skill.example.split(/\r?\n\r?\n/).map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
    </>
  );
}
