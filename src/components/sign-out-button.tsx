"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { callApi } from "@/lib/api-client";
import { useHydrated } from "./use-hydrated";

export function SignOutButton({ goTo }: { goTo: string }) {
  const hydrated = useHydrated();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    const result = await callApi("POST", "/auth/logout");
    // 401 means the session had already ended.
    if (result.ok || result.status === 401) {
      router.replace(goTo);
      router.refresh();
    }
    setBusy(false);
  }

  return (
    <button type="button" className="quiet" onClick={signOut} disabled={!hydrated || busy}>
      Sign out
    </button>
  );
}
