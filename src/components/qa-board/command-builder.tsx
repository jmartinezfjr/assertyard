"use client";

import { useState, type ChangeEvent, type MouseEvent } from "react";
import { claudeLink, commandOf, folderOf, isFullPath, type Skill } from "../../../qa-board/lib/skills";
import { Field } from "../field";
import { useHydrated } from "../use-hydrated";

const FOLDER = "qa-board-folder";
// Some browsers block the storage. The folder is then typed again at each visit.
const storage = <T,>(run: (store: Storage) => T): T | null => {
  try {
    return run(window.localStorage);
  } catch {
    return null;
  }
};

/** Fills in the command of a skill. What is still empty stays visible in the command. */
export function CommandBuilder({ skill }: { skill: Pick<Skill, "name" | "fields"> }) {
  const hydrated = useHydrated();
  const [values, setValues] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [typed, setTyped] = useState<string | null>(null);
  const folder = folderOf(typed ?? (hydrated ? storage((store) => store.getItem(FOLDER)) : null) ?? "");
  const command = commandOf(skill, values, hydrated ? navigator.language : undefined);
  const missing = skill.fields.filter(({ name }) => !values[name]?.trim());

  function open(event: MouseEvent) {
    const problem = missing.length ? `Fill in first: ${missing.map(({ label }) => label).join(", ")}` : isFullPath(folder) ? null : "Give the full path of the folder of the project";
    if (problem) event.preventDefault();
    setMessage(problem ?? "Opening your Claude app. If nothing happens, copy the command and paste it there");
  }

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
      <Field
        label="Folder of the project on this computer"
        name="folder"
        hint="It stays in this browser. Example: C:\projects\assertyard"
        autoComplete="off"
        value={typed ?? folder}
        onChange={(event: ChangeEvent<HTMLInputElement>) => {
          setTyped(event.target.value);
          storage((store) => store.setItem(FOLDER, folderOf(event.target.value)));
          setMessage("");
        }}
      />
      <pre aria-label="Command" tabIndex={0}>
        {command}
      </pre>
      <div className="buttons">
        <a className="button" href={hydrated ? claudeLink(command, folder) : undefined} onClick={open}>
          Open in Claude
        </a>
        <button type="button" className="outline" onClick={copy} disabled={!hydrated}>
          Copy command
        </button>
        <p role="status">{message}</p>
      </div>
    </div>
  );
}
