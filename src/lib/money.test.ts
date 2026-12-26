import { describe, expect, it } from "vitest";
import { formatPrice, parsePrice, priceToInput } from "./money";

describe("parsePrice", () => {
  it.each([
    ["19.99", 1999],
    ["0.01", 1],
    ["5", 500],
    ["5.5", 550],
    ["10000.00", 1_000_000],
    [" 12.30 ", 1230],
    ["0", 0],
  ])("reads %j as %i cents", (text, cents) => {
    expect(parsePrice(text)).toBe(cents);
  });

  it.each(["", "abc", "-10", "1.999", "1,50", "1e3", ".5", "5.", "$5", "1 000"])("rejects %j", (text) => {
    expect(parsePrice(text)).toBeNull();
  });
});

describe("showing prices", () => {
  it("groups thousands and always shows two decimals", () => {
    expect(formatPrice(1)).toBe("$0.01");
    expect(formatPrice(1_000_000)).toBe("$10,000.00");
  });

  it("gives back the same value after a round trip through the form", () => {
    for (const cents of [1, 10, 99, 100, 1999, 1_000_000]) expect(parsePrice(priceToInput(cents))).toBe(cents);
  });
});
