import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { isBoardOn } from "@/server/qa-board";
import type { CurrentUser } from "@/server/sessions";
import { StartOverButton } from "./guest-entry";
import { Logo } from "./marker";
import { NavLinks } from "./nav-links";
import { SignOutButton } from "./sign-out-button";

export function Header({ user }: { user: CurrentUser | null }) {
  return (
    <header className="header band">
      <Link href="/" className="brand">
        <Logo /> {BRAND.name}
      </Link>
      <NavLinks role={user?.role} board={isBoardOn()} />
      {user && (
        <div className="account">
          <span>
            {user.guest ? "Guest" : user.name} {!user.guest && <span className="role">{user.role}</span>}
          </span>
          {user.guest ? <StartOverButton /> : <SignOutButton goTo={user.permanent ? "/" : "/practice/sign-in"} />}
        </div>
      )}
    </header>
  );
}
