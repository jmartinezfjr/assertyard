"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { credentials, fieldErrors, type Workspace } from "@/contracts";
import { callApi } from "@/lib/api-client";
import { Field } from "./field";
import { useHydrated } from "./use-hydrated";

export function SignInForm() {
  const hydrated = useHydrated();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = credentials.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    setMessage("");
    setErrors(input.success ? {} : fieldErrors(input.error));
    if (!input.success) return;
    setBusy(true);
    const result = await callApi("POST", "/auth/login", input.data);
    setBusy(false);
    if (!result.ok) return setMessage(result.error.message);
    router.push("/products");
    router.refresh();
  }

  return (
    <form method="post" onSubmit={submit} noValidate>
      <Field label="Email" name="email" type="email" autoComplete="username" error={errors.email} />
      <Field label="Password" name="password" type="password" autoComplete="current-password" error={errors.password} />
      {message && (
        <p role="alert" className="alert">
          {message}
        </p>
      )}
      <div className="buttons">
        <button type="submit" disabled={!hydrated || busy}>
          Sign in
        </button>
      </div>
    </form>
  );
}

export function PracticeAccounts() {
  const hydrated = useHydrated();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [accounts, setAccounts] = useState<Workspace["accounts"]>([]);

  async function create() {
    setBusy(true);
    const result = await callApi<Workspace>("POST", "/workspaces");
    setBusy(false);
    setMessage(result.ok ? "" : result.error.message);
    if (result.ok) setAccounts(result.data.accounts);
  }

  return (
    <>
      {accounts.length > 0 && (
        <>
          <p>These are two different accounts. One is enough to sign in. Use both to compare what each role can do.</p>
          <ul className="accounts" aria-label="Practice accounts">
            {accounts.map(({ role, email, password }) => (
              <li key={role}>
                <h3>{role === "admin" ? "Admin account" : "Viewer account"}</h3>
                <p>{role === "admin" ? "Changes products, manages users and approves orders" : "Sees products and places orders"}</p>
                <dl>
                  <dt>Email</dt>
                  <dd data-testid={`${role}-email`}>{email}</dd>
                  <dt>Password</dt>
                  <dd data-testid={`${role}-password`}>{password}</dd>
                </dl>
              </li>
            ))}
          </ul>
        </>
      )}
      {message && <p role="alert">{message}</p>}
      <button type="button" onClick={create} disabled={!hydrated || busy}>
        {accounts.length ? "Create other accounts" : "Create practice accounts"}
      </button>
    </>
  );
}
