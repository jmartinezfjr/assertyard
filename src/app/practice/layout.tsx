import Link from "next/link";
import type { ReactNode } from "react";
import { TOPIC_ICONS } from "@/components/practice/topic-icons";
import { TOPICS } from "@/components/practice/topics";

const LINKS = [{ slug: "sign-in", title: "Sign in" } as const, ...TOPICS];

export default function PracticeLayout({ children }: { children: ReactNode }) {
  return (
    <div className="band practice">
      <nav aria-label="Practice pages">
        {LINKS.map(({ slug, title }) => {
          const Icon = TOPIC_ICONS[slug];
          return (
            <Link key={slug} href={`/practice/${slug}`}>
              <Icon size={18} aria-hidden="true" />
              {title}
            </Link>
          );
        })}
      </nav>
      <div>{children}</div>
    </div>
  );
}
