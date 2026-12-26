/** Turns text typed by a person ("19.99") into cents. Returns null when it is not a price. */
export function parsePrice(text: string): number | null {
  const match = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(text.trim());
  if (!match) return null;
  // Working with integers avoids errors such as 19.99 * 100 = 1998.9999999999998.
  return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

const formatter = new Intl.NumberFormat("en-CA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const formatPrice = (cents: number) => `$${formatter.format(cents / 100)}`;

/** The value shown inside the price field. */
export const priceToInput = (cents: number) => (cents / 100).toFixed(2);
