"use client";

import { useState, type ChangeEvent } from "react";
import { commandOf, type Skill } from "../../../qa-board/lib/skills";
import { Field } from "../field";
import { useHydrated } from "../use-hydrated";

/** Fills in the command of a skill. What is still empty stays visible in the command. */
export function CommandBuilder({ skill }: { skill: Pick<Skill, "name" | "fields"> }) {
  const hydrated = useHydrated();
  const [values, setValues] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const command = commandOf(skill, values);
  const missing = skill.fields.filter(({ name }) => !values[name]?.trim());

  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      setMessage(missing.length ? `Copied. Still to fill in: ${missing.map(({ name }) => name).join(", ")}` : "Copied");
    } catch {
      setMessage("The browser did not allow it. Select the command and copy it");
    }
  }

  return (
    <div className="panel command">
      <div className="pair">
        {skill.fields.map(({ name, label, example }) => (
          <Field
            key={name}
            label={label}
            name={name}
            hint={`Example: ${example}`}
            autoComplete="off"
            value={values[name] ?? ""}
            onChange={(event: ChangeEvent<HTMLInputElement>) => {
              setValues((current) => ({ ...current, [name]: event.target.value }));
              setMessage("");
            }}
          />
        ))}
      </div>
      <pre aria-label="Command" tabIndex={0}>
        {command}
      </pre>
      <div className="buttons">
        <button type="button" onClick={copy} disabled={!hydrated}>
          Copy command
        </button>
        <p role="status">{message}</p>
      </div>
    </div>
  );
}
