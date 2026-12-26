"use client";

import { useState, type ChangeEvent } from "react";
import { Exercise } from "./exercise";

const MAX_BYTES = 100_000;

export function Files() {
  const [error, setError] = useState("");
  const [files, setFiles] = useState<{ name: string; size: number; lines: number }[]>([]);

  async function read(event: ChangeEvent<HTMLInputElement>) {
    const chosen = [...(event.target.files ?? [])];
    const wrong = chosen.find((file) => !/\.(csv|txt)$/i.test(file.name));
    const large = chosen.find((file) => file.size > MAX_BYTES);
    setError(wrong ? `${wrong.name} is not a CSV or TXT file` : large ? `${large.name} is larger than 100 KB` : "");
    setFiles(
      wrong || large
        ? []
        : await Promise.all(chosen.map(async (file) => ({ name: file.name, size: file.size, lines: (await file.text()).split("\n").filter(Boolean).length }))),
    );
  }

  function download() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["test,result\nLogin works,passed\nCoupon is applied,passed\n"], { type: "text/csv" }));
    link.download = "results.csv";
    link.click();
    // The browser needs the address for a moment after the click.
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  }

  return (
    <>
      <Exercise title="Upload" task="Send two valid files at once. Then try an image, and a file larger than 100 KB. Files stay in your browser.">
        <div className="field">
          <label htmlFor="files">Result files</label>
          <input id="files" type="file" multiple accept=".csv,.txt" onChange={read} aria-invalid={error ? true : undefined} aria-describedby="files-hint files-error" />
          <p id="files-hint" className="hint">
            CSV or TXT, up to 100 KB each
          </p>
          <p id="files-error" className="error" role="alert">
            {error}
          </p>
        </div>
        <ul aria-label="Files read">
          {files.map((file) => (
            <li key={file.name}>
              {file.name}: {file.lines} lines, {file.size} bytes
            </li>
          ))}
        </ul>
      </Exercise>
      <Exercise title="Download" task="Download the file and check its name and its content.">
        <button type="button" onClick={download}>
          Download results
        </button>
      </Exercise>
    </>
  );
}
