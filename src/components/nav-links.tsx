"use client";

import { Braces, ClipboardList, Crosshair, Package, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@/contracts";

const LINKS = [
  { href: "/products", label: "Products", Icon: Package },
  { href: "/orders", label: "Orders", Icon: ClipboardList },
  { href: "/users", label: "Users", Icon: Users },
  { href: "/practice", label: "Practice", Icon: Crosshair },
  { href: "/api-docs", label: "API", Icon: Braces },
];

export function NavLinks({ role }: { role?: Role }) {
  const path = usePathname();
  const isCurrent = (href: string) => path === href || path.startsWith(`${href}/`);
  return (
    <nav aria-label="Main">
      {LINKS.filter(({ href }) => href !== "/users" || role !== "viewer").map(({ href, label, Icon }) => (
        <Link key={href} href={href} aria-current={isCurrent(href) ? "page" : undefined}>
          <Icon size={18} aria-hidden="true" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
