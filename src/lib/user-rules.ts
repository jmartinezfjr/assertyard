import type { ManagedUser, UserChange } from "@/contracts";

/**
 * Why a change to a user is not allowed, or null when it is.
 * `otherAdmins` is how many other active admins the workspace has.
 */
export function userChangeProblem(
  target: Pick<ManagedUser, "id" | "role" | "active"> & { owner: boolean },
  change: UserChange,
  actorId: string,
  otherAdmins: number,
): string | null {
  const role = change.role ?? target.role;
  const active = change.active ?? target.active;
  if (role === target.role && active === target.active) return null;
  if (target.id === actorId) return "You cannot change your own access";
  if (target.owner) return "The owner's access cannot be changed";
  const wasAdmin = target.role === "admin" && target.active;
  const staysAdmin = role === "admin" && active;
  if (wasAdmin && !staysAdmin && otherAdmins === 0) return "A workspace needs at least one active admin";
  return null;
}
