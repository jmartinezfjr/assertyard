import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { STAGE_ICONS } from "@/components/qa-board/stages";
import { isBoardOn, listSkills } from "@/server/qa-board";

export default async function BoardLayout({ children }: { children: ReactNode }) {
  if (!isBoardOn()) notFound();
  return (
    <div className="band practice">
      <nav aria-label="Skills" className="skills">
        {(await listSkills()).map(({ name, title, stage }) => {
          const Icon = STAGE_ICONS[stage];
          return (
            <Link key={name} href={`/qa-board/${name}`}>
              <Icon size={18} aria-hidden="true" />
              {title}
            </Link>
          );
        })}
      </nav>
      <div className="skill">{children}</div>
    </div>
  );
}
