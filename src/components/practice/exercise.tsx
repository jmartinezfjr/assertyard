"use client";

import { useId, type ReactNode } from "react";
import { useHydrated } from "../use-hydrated";

/** A titled exercise. Its controls stay disabled until the page is ready. */
export function Exercise({ title, task, children }: { title: string; task: string; children: ReactNode }) {
  const id = useId();
  const hydrated = useHydrated();
  return (
    <section className="exercise" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <p className="task">{task}</p>
      <fieldset disabled={!hydrated} aria-labelledby={id}>
        {children}
      </fieldset>
    </section>
  );
}
