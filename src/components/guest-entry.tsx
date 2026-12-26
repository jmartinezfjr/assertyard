"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { callApi } from "@/lib/api-client";
import { useHydrated } from "./use-hydrated";

// Shared by every caller, so React running an effect twice does not create two workspaces.
let entering: ReturnType<typeof callApi> | undefined;

function useGuestEntry() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const enter = useCallback(async () => {
    entering ??= callApi("POST", "/auth/guest");
    const result = await entering;
    entering = undefined;
    setError(result.ok ? "" : result.error.message);
    if (result.ok) router.refresh();
    setBusy(false);
  }, [router]);

  const start = () => {
    setBusy(true);
    void enter();
  };
  return { busy, error, enter, start };
}

/** Shown in place of a page that needs data. Visitors get in without seeing a sign-in screen. */
export function GuestEntry({ ended }: { ended: boolean }) {
  const hydrated = useHydrated();
  const { busy, error, enter, start } = useGuestEntry();
  useEffect(() => {
    if (!ended) void enter();
  }, [ended, enter]);

  if (!ended && !error) return <p role="status">Preparing your practice data…</p>;
  return (
    <>
      {error ? (
        <p role="alert" className="alert">
          {error}
        </p>
      ) : (
        <p>Your last session is over. Practice data is deleted two hours after its last use.</p>
      )}
      <div className="buttons">
        <button type="button" onClick={start} disabled={!hydrated || busy}>
          Start with new data
        </button>
      </div>
    </>
  );
}

export function StartOverButton() {
  const hydrated = useHydrated();
  const { busy, error, start } = useGuestEntry();
  return (
    <>
      {error && <span role="alert">{error}</span>}
      <button type="button" className="quiet" onClick={start} disabled={!hydrated || busy}>
        Start over
      </button>
    </>
  );
}
