"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { callApi } from "@/lib/api-client";

/** Sends a change and handles what every form shares: busy state, errors and an ended session. */
export function useSave() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function save<T = unknown>(...args: Parameters<typeof callApi>): Promise<{ data: T } | null> {
    setBusy(true);
    setMessage("");
    const result = await callApi<T>(...args);
    setBusy(false);
    if (result.ok) return { data: result.data };
    // The page then explains that the session is over.
    if (result.status === 401) router.refresh();
    setErrors(result.error.fields ?? {});
    setMessage(result.error.message);
    return null;
  }
  return { busy, message, errors, setErrors, save };
}
