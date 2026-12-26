"use client";

import { useState } from "react";
import { Exercise } from "./exercise";

const COLUMNS = ["To test", "Passed", "Failed"] as const;
type Column = (typeof COLUMNS)[number];
const START: Record<string, Column> = { "Login works": "To test", "Coupon is applied": "To test", "Stock goes down": "To test" };

export function DragAndDrop() {
  const [cards, setCards] = useState(START);
  const move = (card: string, column: Column) => setCards((current) => (card in current ? { ...current, [card]: column } : current));
  return (
    <Exercise title="Test board" task="Drag “Login works” to Passed. Then move “Stock goes down” to Failed using only its list, as a keyboard user would.">
      <div className="board">
        {COLUMNS.map((column) => (
          <section
            key={column}
            aria-label={column}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => [event.preventDefault(), move(event.dataTransfer.getData("text/plain"), column)]}
          >
            <h3>
              {column} ({Object.values(cards).filter((place) => place === column).length})
            </h3>
            {Object.entries(cards)
              .filter(([, place]) => place === column)
              .map(([card]) => (
                <div key={card} className="card" draggable onDragStart={(event) => event.dataTransfer.setData("text/plain", card)}>
                  <span>{card}</span>
                  <select aria-label={`Column of ${card}`} value={column} onChange={(event) => move(card, event.target.value as Column)}>
                    {COLUMNS.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </div>
              ))}
          </section>
        ))}
      </div>
      <button type="button" className="quiet" onClick={() => setCards(START)}>
        Reset the board
      </button>
    </Exercise>
  );
}
