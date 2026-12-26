"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { fieldErrors, newUser, type createdUser, type ManagedUser, type UserChange } from "@/contracts";
import type { z } from "zod";
import { Dialog } from "./dialog";
import { Field } from "./field";
import { useHydrated } from "./use-hydrated";
import { useSave } from "./use-save";

type Created = z.infer<typeof createdUser>;

function NewUserDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (created: Created) => void }) {
  const { busy, message, errors, setErrors, save } = useSave();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = newUser.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    setErrors(input.success ? {} : fieldErrors(input.error));
    if (!input.success) return;
    const created = await save<Created>("POST", "/users", input.data);
    if (created) onCreated(created.data);
  }

  return (
    <Dialog title="New user" onClose={onClose}>
      <form method="post" onSubmit={submit} noValidate>
        <Field label="Name" name="name" autoComplete="off" hint="Invent one. The email is created for you." error={errors.name} />
        <Field label="Role" name="role" defaultValue="" error={errors.role}>
          <option value="">Choose one</option>
          <option value="admin">Admin</option>
          <option value="viewer">Viewer</option>
        </Field>
        {message && (
          <p role="alert" className="alert">
            {message}
          </p>
        )}
        <div className="buttons">
          <button type="button" className="quiet" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" disabled={busy}>
            Create user
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export function UserTable({ users, currentId }: { users: ManagedUser[]; currentId: string }) {
  const hydrated = useHydrated();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [created, setCreated] = useState<Created | null>(null);
  const { busy, message, save } = useSave();

  async function change(user: ManagedUser, value: UserChange) {
    await save("PATCH", `/users/${user.id}`, value);
    router.refresh();
  }

  return (
    <>
      <div className="toolbar">
        <p>
          {users.length} {users.length === 1 ? "user" : "users"}
        </p>
        <button type="button" disabled={!hydrated} onClick={() => setAdding(true)}>
          <Plus size={18} aria-hidden="true" />
          New user
        </button>
      </div>
      {created && (
        <div role="status" className="result">
          <strong>{created.user.name} was created. The password is shown only now.</strong>
          <dl>
            <div>
              <dt>Email</dt>
              <dd data-testid="new-email">{created.user.email}</dd>
            </div>
            <div>
              <dt>Password</dt>
              <dd data-testid="new-password">{created.password}</dd>
            </div>
          </dl>
        </div>
      )}
      {message && (
        <p role="alert" className="alert">
          {message}
        </p>
      )}
      <div className="scroll" role="region" aria-label="User list" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Email</th>
              <th scope="col">Role</th>
              <th scope="col">Access</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <th scope="row">{user.name}</th>
                <td>{user.email}</td>
                <td>
                  <select
                    aria-label={`Role of ${user.name}`}
                    className="compact"
                    value={user.role}
                    disabled={!hydrated || busy || user.id === currentId}
                    onChange={(event) => change(user, { role: event.target.value as ManagedUser["role"] })}
                  >
                    <option value="admin">Admin</option>
                    <option value="viewer">Viewer</option>
                  </select>
                </td>
                <td>{user.active ? "Active" : "Deactivated"}</td>
                <td className="actions">
                  {user.id === currentId ? (
                    "This is you"
                  ) : (
                    <button
                      type="button"
                      className="quiet"
                      aria-label={`${user.active ? "Deactivate" : "Activate"} ${user.name}`}
                      disabled={!hydrated || busy}
                      onClick={() => change(user, { active: !user.active })}
                    >
                      {user.active ? "Deactivate" : "Activate"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {adding && (
        <NewUserDialog
          onClose={() => setAdding(false)}
          onCreated={(value) => {
            setCreated(value);
            setAdding(false);
            router.refresh();
          }}
        />
      )}
    </>
  );
}
