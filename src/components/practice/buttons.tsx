"use client";

import { useState } from "react";
import { Exercise } from "./exercise";

export function Buttons() {
  const [last, setLast] = useState("");
  const [count, setCount] = useState(0);
  const [bold, setBold] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [keys, setKeys] = useState("");
  return (
    <>
      <Exercise title="Kinds of click" task="Trigger all three and check the message after each one.">
        <div className="buttons">
          <button type="button" onClick={() => setLast("Single click")}>
            Click me
          </button>
          <button type="button" onDoubleClick={() => setLast("Double click")}>
            Double-click me
          </button>
          <button type="button" onContextMenu={(event) => [event.preventDefault(), setLast("Right click")]}>
            Right-click me
          </button>
        </div>
        <p role="status">{last}</p>
      </Exercise>
      <Exercise title="Counter" task="Reach 5, go back to 0, and prove that it never goes below zero.">
        <div className="buttons">
          <button type="button" className="outline" aria-label="Decrease" disabled={count === 0} onClick={() => setCount(count - 1)}>
            -
          </button>
          <output aria-label="Count" className="count">
            {count}
          </output>
          <button type="button" className="outline" aria-label="Increase" onClick={() => setCount(count + 1)}>
            +
          </button>
        </div>
      </Exercise>
      <Exercise title="States" task="Check the pressed state of the toggle, and that the launch button only works after you unlock it.">
        <div className="buttons">
          <button type="button" className="outline" aria-pressed={bold} onClick={() => setBold(!bold)}>
            Bold
          </button>
          <label className="inline">
            <input type="checkbox" checked={unlocked} onChange={(event) => setUnlocked(event.target.checked)} /> Unlock
          </label>
          <button type="button" disabled={!unlocked} onClick={() => setLast("Launched")}>
            Launch
          </button>
        </div>
        <p data-testid="launch-result">{last === "Launched" && "Launched"}</p>
      </Exercise>
      <Exercise title="Hover and focus" task="Make the hint appear with the mouse, then with the Tab key.">
        <span className="tooltip">
          <button type="button" className="outline" aria-describedby="hint">
            Delivery time
          </button>
          <span role="tooltip" id="hint">
            Two to five business days
          </span>
        </span>
      </Exercise>
      <Exercise title="Keyboard" task="Focus the box and press Ctrl+S, then an arrow key. Check what it reports.">
        <div className="field">
          <label htmlFor="keys">Press any key here</label>
          <input
            id="keys"
            readOnly
            value={keys}
            onKeyDown={(event) => {
              if (event.key === "Tab") return;
              event.preventDefault();
              setKeys([event.ctrlKey && event.key !== "Control" && "Ctrl", event.shiftKey && event.key !== "Shift" && "Shift", event.key].filter(Boolean).join("+"));
            }}
          />
        </div>
      </Exercise>
    </>
  );
}
