import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CommandBuilder } from "@/components/qa-board/command-builder";
import { isBoardOn, listSessions, listSkills, projectFolder } from "@/server/qa-board";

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
  const sessions = await listSessions();
  const fields = skill.fields.map((field) => ({ ...field, options: sessions.filter(({ files }) => field.choose && files.includes(field.choose)).map(({ folder, title }) => ({ value: folder, title })) }));
  return (
    <>
      <h1>{skill.title}</h1>
      <Items title="Use it when" items={skill.useWhen} />
      <h2>Start</h2>
      <p>Your own Claude does the work, so it opens in a new conversation with everything written. You only send it. Several skills can run at the same time.</p>
      <CommandBuilder name={skill.name} fields={fields} folder={projectFolder()} />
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
