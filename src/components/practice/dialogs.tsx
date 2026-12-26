"use client";

import { useEffect, useState } from "react";
import { Dialog } from "../dialog";
import { Exercise } from "./exercise";

const TABS = [
  ["Details", "A quartered target used to track movement in crash tests."],
  ["Reviews", "Four out of five testers found a bug with it."],
  ["Shipping", "Ships in one business day."],
] as const;

export function Dialogs() {
  const [answer, setAnswer] = useState("");
  const [modal, setModal] = useState(false);
  const [plan, setPlan] = useState("");
  const [toast, setToast] = useState(false);
  const [tab, setTab] = useState(0);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(false), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <>
      <Exercise title="Browser dialogs" task="Accept and dismiss each one. These are not part of the page, so locators cannot find them.">
        <div className="buttons">
          <button type="button" onClick={() => [window.alert("The tests are running"), setAnswer("Alert closed")]}>
            Show alert
          </button>
          <button type="button" onClick={() => setAnswer(window.confirm("Delete the report?") ? "Report deleted" : "Report kept")}>
            Show confirm
          </button>
          <button
            type="button"
            onClick={() => {
              const name = window.prompt("What is your name?");
              setAnswer(name === null ? "No name given" : `Hello, ${name}`);
            }}
          >
            Show prompt
          </button>
        </div>
        <p role="status">{answer}</p>
      </Exercise>
      <Exercise title="Modal" task="Choose a plan. Then open it again, close it with Escape, and check that the choice did not change.">
        <button type="button" onClick={() => setModal(true)}>
          Choose a plan
        </button>
        <p data-testid="plan">{plan ? `Plan: ${plan}` : "No plan chosen"}</p>
        {modal && (
          <Dialog title="Choose a plan" onClose={() => setModal(false)}>
            <div className="buttons">
              {["Free", "Team"].map((name) => (
                <button key={name} type="button" onClick={() => [setPlan(name), setModal(false)]}>
                  {name}
                </button>
              ))}
            </div>
          </Dialog>
        )}
      </Exercise>
      <Exercise title="Message that disappears" task="Check that it appears, and that it is gone after three seconds, without a fixed wait.">
        <button type="button" onClick={() => setToast(true)}>
          Save settings
        </button>
        <p role="status">{toast && "Settings saved"}</p>
      </Exercise>
      <Exercise title="Tabs" task="Open Shipping with the mouse, then move back to Details with the arrow keys.">
        <div role="tablist" aria-label="Product information" className="tabs">
          {TABS.map(([name], index) => (
            <button
              key={name}
              type="button"
              role="tab"
              id={`tab-${index}`}
              aria-selected={index === tab}
              aria-controls="tab-panel"
              tabIndex={index === tab ? 0 : -1}
              className="quiet"
              onClick={() => setTab(index)}
              onKeyDown={(event) => {
                const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
                if (!step) return;
                const next = (index + step + TABS.length) % TABS.length;
                setTab(next);
                document.getElementById(`tab-${next}`)?.focus();
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <div role="tabpanel" id="tab-panel" aria-labelledby={`tab-${tab}`} tabIndex={0}>
          <p>{TABS[tab]![1]}</p>
        </div>
      </Exercise>
      <Exercise title="New tab and hidden content" task="Follow the link and check the page that opens. Then expand the answer.">
        <p>
          <a href="/api-docs" target="_blank" rel="noopener">
            Open the API page in a new tab
          </a>
        </p>
        <details>
          <summary>Why are there two kinds of dialog?</summary>
          <p>The browser draws one kind. The page draws the other, so it can be styled and located.</p>
        </details>
      </Exercise>
    </>
  );
}
