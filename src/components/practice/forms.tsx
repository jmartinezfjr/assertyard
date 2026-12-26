"use client";

import { useState, type FormEvent } from "react";
import { Field } from "../field";
import { Exercise } from "./exercise";

const CITIES = ["Calgary", "Halifax", "Montreal", "Ottawa", "Quebec City", "Toronto", "Vancouver", "Winnipeg"];
const SKILLS = ["Playwright", "API testing", "Accessibility", "Performance"];

function Registration() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState<[string, string][]>([]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? "").trim();
    const found: Record<string, string> = {};
    if (!text("fullName")) found.fullName = "Enter your name";
    if (!/^\S+@\S+\.\S+$/.test(text("contact"))) found.contact = "Enter an email like name@example.com";
    if (!text("level")) found.level = "Choose a level";
    if (!data.has("terms")) found.terms = "Accept the rules to continue";
    setErrors(found);
    setSummary(
      Object.keys(found).length
        ? []
        : [
            ["Name", text("fullName")],
            ["Email", text("contact")],
            ["Level", text("level")],
            ["Skills", data.getAll("skills").join(", ") || "None"],
            ["Contact by", text("channel")],
            ["Start date", text("start") || "Not chosen"],
            ["Notes", text("notes") || "None"],
          ],
    );
  }

  return (
    <form method="post" onSubmit={submit} noValidate>
      <div className="pair">
        <Field label="Full name" name="fullName" error={errors.fullName} />
        <Field label="Contact email" name="contact" type="email" error={errors.contact} />
        <Field label="Level" name="level" defaultValue="" error={errors.level}>
          <option value="">Choose one</option>
          <option>Junior</option>
          <option>Intermediate</option>
          <option>Senior</option>
        </Field>
        <Field label="Start date" name="start" type="date" />
      </div>
      <fieldset className="choices">
        <legend>Skills</legend>
        {SKILLS.map((skill) => (
          <label key={skill}>
            <input type="checkbox" name="skills" value={skill} /> {skill}
          </label>
        ))}
      </fieldset>
      <fieldset className="choices">
        <legend>Contact me by</legend>
        {["Email", "Phone", "Chat"].map((channel, index) => (
          <label key={channel}>
            <input type="radio" name="channel" value={channel} defaultChecked={index === 0} /> {channel}
          </label>
        ))}
      </fieldset>
      <div className="field">
        <label htmlFor="notes">Notes</label>
        <textarea id="notes" name="notes" rows={3} />
      </div>
      <div className="choices">
        <label>
          <input type="checkbox" name="terms" aria-invalid={errors.terms ? true : undefined} aria-describedby={errors.terms && "terms-error"} /> I accept the
          practice rules
        </label>
        {errors.terms && (
          <p id="terms-error" className="error">
            {errors.terms}
          </p>
        )}
      </div>
      <div className="buttons">
        <button type="submit">Send registration</button>
        <button type="reset" className="quiet" onClick={() => [setErrors({}), setSummary([])]}>
          Clear
        </button>
      </div>
      {summary.length > 0 && (
        <div role="status" className="result">
          <strong>Registration received</strong>
          <dl>
            {summary.map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </form>
  );
}

function OtherControls() {
  const [volume, setVolume] = useState(40);
  const [alerts, setAlerts] = useState(false);
  const [shown, setShown] = useState(false);
  return (
    <div className="pair">
      <div className="field">
        <label htmlFor="volume">Volume</label>
        <input id="volume" type="range" min={0} max={100} step={10} value={volume} onChange={(event) => setVolume(Number(event.target.value))} />
        <output htmlFor="volume">{volume}%</output>
      </div>
      <div className="field">
        <span id="alerts-label">
          <strong>Email alerts</strong>
        </span>
        <button type="button" role="switch" aria-checked={alerts} aria-labelledby="alerts-label" className="switch" onClick={() => setAlerts(!alerts)}>
          {alerts ? "On" : "Off"}
        </button>
      </div>
      <div className="field">
        <label htmlFor="secret">Secret word</label>
        <input id="secret" type={shown ? "text" : "password"} autoComplete="off" />
        <button type="button" className="quiet" onClick={() => setShown(!shown)}>
          {shown ? "Hide" : "Show"} secret word
        </button>
      </div>
      <Field label="Meeting time" name="time" type="time" />
      <Field label="Favourite colour" name="colour" type="color" defaultValue="#ffc700" />
    </div>
  );
}

function CityPicker() {
  const [text, setText] = useState("");
  const [city, setCity] = useState("");
  const [active, setActive] = useState(-1);
  const options = text && text !== city ? CITIES.filter((name) => name.toLowerCase().includes(text.toLowerCase())) : [];

  function choose(name: string) {
    setCity(name);
    setText(name);
    setActive(-1);
  }

  return (
    <div className="field combo">
      <label htmlFor="city">City</label>
      <input
        id="city"
        role="combobox"
        aria-expanded={options.length > 0}
        aria-controls="city-options"
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `city-${active}` : undefined}
        autoComplete="off"
        value={text}
        onChange={(event) => [setText(event.target.value), setCity(""), setActive(-1)]}
        onKeyDown={(event) => {
          if (!options.length) return;
          if (event.key === "ArrowDown") setActive((active + 1) % options.length);
          else if (event.key === "ArrowUp") setActive((active - 1 + options.length) % options.length);
          else if (event.key === "Enter" && options[active]) choose(options[active]);
          else return;
          event.preventDefault();
        }}
      />
      <ul id="city-options" role="listbox" aria-label="Cities" hidden={!options.length}>
        {options.map((name, index) => (
          // Keyboard use happens in the input, as the combobox pattern defines.
          <li key={name} id={`city-${index}`} role="option" aria-selected={index === active} onClick={() => choose(name)}>
            {name}
          </li>
        ))}
      </ul>
      <p role="status">{city && `You chose ${city}`}</p>
    </div>
  );
}

export function Forms() {
  return (
    <>
      <Exercise title="Registration" task="Send it empty and check every message. Then fill it in and compare the summary with what you typed.">
        <Registration />
      </Exercise>
      <Exercise title="Other controls" task="Set the volume to 70%, turn alerts on, and prove that the secret word becomes readable.">
        <OtherControls />
      </Exercise>
      <Exercise title="City with suggestions" task="Type “to” and choose Toronto, once with the mouse and once with only the keyboard.">
        <CityPicker />
      </Exercise>
    </>
  );
}
