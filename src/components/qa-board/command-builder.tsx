"use client";

import { useState, type ChangeEvent, type MouseEvent } from "react";
import { claudeLink, commandOf, type SkillField } from "../../../qa-board/lib/skills";
import { Field } from "../field";
import { useHydrated } from "../use-hydrated";

interface Props {
  name: string;
  /** The options are the test sessions that already have what the skill needs. */
  fields: (SkillField & { options: { value: string; title: string }[] })[];
  folder?: string;
}

const OTHER = "other";
// The environment is usually the same one. A branch changes each time, so an old one could be used by mistake.
const REMEMBERED = "address";
const keyOf = (field: string) => `qa-board-${field}`;
// Some browsers block the storage. The address is then typed again at each visit.
const storage = <T,>(run: (store: Storage) => T): T | null => {
  try {
    return run(window.localStorage);
  } catch {
    return null;
  }
};

/** Asks only for what the board cannot know, and opens the skill in the Claude app. */
export function CommandBuilder({ name, fields, folder }: Props) {
  const hydrated = useHydrated();
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

  const choiceOf = ({ name: field, options }: Props["fields"][number]) => chosen[field] ?? options[0]?.value ?? OTHER;
  const textOf = (field: string) => typed[field] ?? (field === REMEMBERED && hydrated ? storage((store) => store.getItem(keyOf(field))) : null) ?? "";
  const values = Object.fromEntries(fields.map((field) => [field.name, choiceOf(field) === OTHER ? textOf(field.name) : choiceOf(field)]));
  const command = commandOf({ name, fields }, values);
  const missing = fields.filter((field) => !values[field.name]?.trim()).map(({ label }) => label);

  function open(event: MouseEvent) {
    if (missing.length) event.preventDefault();
    setMessage(missing.length ? `Fill in first: ${missing.join(", ")}` : "Opening your Claude app. If nothing happens, use the command below");
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      setMessage(missing.length ? `Copied. Still to fill in: ${missing.join(", ")}` : "Copied");
    } catch {
      setMessage("The browser did not allow it. Select the command and copy it");
    }
  }

  return (
    <div className="panel command">
      {fields.map((field) => {
        const { name: key, label, example, note, options } = field;
        return (
          <div key={key}>
            {options.length > 0 && (
              <Field
                label={label}
                name={key}
                value={choiceOf(field)}
                onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                  setChosen((current) => ({ ...current, [key]: event.target.value }));
                  setMessage("");
                }}
              >
                {options.map(({ value, title }) => (
                  <option key={value} value={value}>
                    {title}
                  </option>
                ))}
                <option value={OTHER}>Another one</option>
              </Field>
            )}
            {choiceOf(field) === OTHER && (
              <Field
                label={options.length ? `Link or file: ${label.toLowerCase()}` : label}
                name={options.length ? `${key}-other` : key}
                hint={`${note ? `${note}. ` : ""}Example: ${example}`}
                autoComplete="off"
                value={textOf(key)}
                onChange={(event: ChangeEvent<HTMLInputElement>) => {
                  const { value } = event.target;
                  setTyped((current) => ({ ...current, [key]: value }));
                  if (key === REMEMBERED) storage((store) => store.setItem(keyOf(key), value.trim()));
                  setMessage("");
                }}
              />
            )}
          </div>
        );
      })}
      <div className="buttons">
        <a className="button" href={hydrated ? claudeLink(command, folder) : undefined} onClick={open}>
          Open in Claude
        </a>
        <p role="status">{message}</p>
      </div>
      <details>
        <summary>First time here, or no Claude app?</summary>
        <p>
          Install the skills once. Send this in Claude Code: <code>/plugin install qa --marketplace jmartinezfjr/assertyard</code>
        </p>
        <p>Without the app, copy the command and send it in Claude Code:</p>
        <pre aria-label="Command" tabIndex={0}>
          {command}
        </pre>
        <button type="button" className="outline" onClick={copy} disabled={!hydrated}>
          Copy command
        </button>
      </details>
    </div>
  );
}
