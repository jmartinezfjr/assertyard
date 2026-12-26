"use client";

import { useState } from "react";
import { formatPrice } from "@/lib/money";
import { Exercise } from "./exercise";

const RUNS = [
  { id: 101, suite: "Checkout", tests: 42, cost: 1250 },
  { id: 102, suite: "Accounts", tests: 9, cost: 310 },
  { id: 103, suite: "Search", tests: 118, cost: 2075 },
  { id: 104, suite: "Billing", tests: 27, cost: 990 },
  { id: 105, suite: "Reports", tests: 63, cost: 1540 },
];
const COLUMNS = [
  ["suite", "Suite"],
  ["tests", "Tests"],
  ["cost", "Cost"],
] as const;

export function Tables() {
  const [sort, setSort] = useState<{ by: (typeof COLUMNS)[number][0]; down: boolean }>({ by: "suite", down: false });
  const [chosen, setChosen] = useState<number[]>([]);
  const rows = RUNS.toSorted((a, b) => {
    const order = sort.by === "suite" ? a.suite.localeCompare(b.suite) : a[sort.by] - b[sort.by];
    return sort.down ? -order : order;
  });
  const total = RUNS.filter((run) => chosen.includes(run.id)).reduce((sum, run) => sum + run.cost, 0);

  return (
    <Exercise
      title="Test runs"
      task="Sort by tests and check that 9 comes before 27, which text sorting gets wrong. Select two rows and check the total. Then use “select all”."
    >
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">
                <input
                  type="checkbox"
                  aria-label="Select all"
                  checked={chosen.length === RUNS.length}
                  ref={(element) => {
                    if (element) element.indeterminate = chosen.length > 0 && chosen.length < RUNS.length;
                  }}
                  onChange={(event) => setChosen(event.target.checked ? RUNS.map((run) => run.id) : [])}
                />
              </th>
              {COLUMNS.map(([by, label]) => (
                <th key={by} scope="col" aria-sort={sort.by === by ? (sort.down ? "descending" : "ascending") : undefined}>
                  <button type="button" className="quiet" onClick={() => setSort({ by, down: sort.by === by && !sort.down })}>
                    {label} {sort.by === by && <span aria-hidden="true">{sort.down ? "▼" : "▲"}</span>}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((run) => (
              <tr key={run.id}>
                <td>
                  <input
                    type="checkbox"
                    aria-label={`Select ${run.suite}`}
                    checked={chosen.includes(run.id)}
                    onChange={(event) => setChosen(event.target.checked ? [...chosen, run.id] : chosen.filter((id) => id !== run.id))}
                  />
                </td>
                <th scope="row">{run.suite}</th>
                <td>{run.tests}</td>
                <td>{formatPrice(run.cost)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p role="status">
        {chosen.length} selected, {formatPrice(total)}
      </p>
    </Exercise>
  );
}
