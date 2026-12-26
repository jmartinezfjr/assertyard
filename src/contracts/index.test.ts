import { describe, expect, it } from "vitest";
import { fieldErrors, LIMITS, productInput, productQuery } from "./index";

const valid = { name: "Keyboard", sku: "KEY-001", category: "Accessories", priceCents: 5000, stock: 10 };
const errorsFor = (change: object) => {
  const result = productInput.safeParse({ ...valid, ...change });
  return result.success ? {} : fieldErrors(result.error);
};

describe("product rules", () => {
  // Boundary value analysis: the last valid value and the first invalid one on each side.
  it.each([
    ["priceCents", 1],
    ["priceCents", LIMITS.priceCents],
    ["stock", 0],
    ["stock", LIMITS.stock],
    ["name", "a"],
    ["name", "a".repeat(LIMITS.name)],
    ["sku", "ABC"],
    ["sku", "A".repeat(20)],
  ])("accepts %s = %j", (field, value) => {
    expect(errorsFor({ [field]: value })).toEqual({});
  });

  it.each([
    ["priceCents", 0, "Price must be at least 0.01"],
    ["priceCents", LIMITS.priceCents + 1, "Price must be at most 10,000.00"],
    ["priceCents", 10.5, "Enter a valid price"],
    ["priceCents", Number.NaN, "Enter a valid price"],
    ["stock", -1, "Stock cannot be negative"],
    ["stock", LIMITS.stock + 1, "Stock must be at most 9999"],
    ["name", "", "Name is required"],
    ["name", "   ", "Name is required"],
    ["name", undefined, "Name is required"],
    ["name", "a".repeat(LIMITS.name + 1), "Use at most 80 characters"],
    ["sku", "AB", "Use 3 to 20 capital letters, numbers or hyphens"],
    ["sku", "A".repeat(21), "Use 3 to 20 capital letters, numbers or hyphens"],
    ["sku", "key-001", "Use 3 to 20 capital letters, numbers or hyphens"],
    ["category", "Food", "Choose a category"],
  ])("rejects %s = %j", (field, value, message) => {
    expect(errorsFor({ [field]: value })).toEqual({ [field]: message });
  });

  it("names every wrong field at once, including unknown ones", () => {
    expect(errorsFor({ stock: -1, sku: "", owner: "me" })).toEqual({
      stock: "Stock cannot be negative",
      sku: "Use 3 to 20 capital letters, numbers or hyphens",
      owner: "Unknown field",
    });
  });

  it("removes spaces around the name", () => {
    expect(productInput.parse({ ...valid, name: "  Keyboard " }).name).toBe("Keyboard");
  });
});

describe("product query", () => {
  it("fills in the defaults", () => {
    expect(productQuery.parse({})).toEqual({ search: "", sort: "name", page: 1, pageSize: 10 });
  });

  it.each([{ page: "0" }, { page: "abc" }, { pageSize: "51" }, { sort: "color" }, { category: "Food" }, { color: "red" }])("rejects %j", (query) => {
    expect(productQuery.safeParse(query).success).toBe(false);
  });
});
