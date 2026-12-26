import type { Metadata } from "next";
import { GuestEntry } from "@/components/guest-entry";
import { UserTable } from "@/components/user-table";
import { currentVisitor } from "@/server/current-user";
import { getDb } from "@/server/db";
import { listUsers } from "@/server/users";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage() {
  const { user, ended } = await currentVisitor();
  return (
    <div className="band">
      <h1>Users</h1>
      {!user ? (
        <GuestEntry ended={ended} />
      ) : user.role !== "admin" ? (
        <p>Only admins can manage users.</p>
      ) : (
        <>
          <p>A deactivated user is signed out at once. You cannot change your own access, and one admin must always remain.</p>
          <UserTable users={(await listUsers(await getDb(), user.workspaceId)).items} currentId={user.id} />
        </>
      )}
    </div>
  );
}
