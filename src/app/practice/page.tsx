import type { Metadata } from "next";
import Link from "next/link";
import { TOPIC_ICONS } from "@/components/practice/topic-icons";
import { TOPICS } from "@/components/practice/topics";

export const metadata: Metadata = { title: "Practice" };

const FLOWS = [
  { icon: "orders", href: "/orders/new", title: "Order flow", summary: "Cart, coupon, stock, approval and history" },
  { icon: "users", href: "/users", title: "Users and permissions", summary: "Create people, change roles and end access" },
  { icon: "sign-in", href: "/practice/sign-in", title: "Sign in", summary: "Valid and invalid accounts, and two roles" },
] as const;

const ELEMENTS = TOPICS.map(({ slug, title, summary }) => ({ icon: slug, href: `/practice/${slug}`, title, summary }));

function Topics({ items }: { items: readonly { icon: keyof typeof TOPIC_ICONS; href: string; title: string; summary: string }[] }) {
  return (
    <ul className="topics">
      {items.map(({ icon, href, title, summary }) => {
        const Icon = TOPIC_ICONS[icon];
        return (
          <li key={href}>
            <Icon size={24} aria-hidden="true" />
            <div>
              <Link href={href}>{title}</Link>
              <p>{summary}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default function PracticePage() {
  return (
    <>
      <h1>Practice</h1>
      <p>Each page has one kind of challenge, and each exercise says what to prove.</p>
      <h2>Complete flows</h2>
      <Topics items={FLOWS} />
      <h2>One element at a time</h2>
      <Topics items={ELEMENTS} />
    </>
  );
}
