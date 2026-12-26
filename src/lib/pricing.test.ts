import { describe, expect, it } from "vitest";
import { calculateQuote, couponProblem, subtotalOf } from "./pricing";

it("adds up price times quantity", () => {
  expect(subtotalOf([])).toBe(0);
  expect(subtotalOf([{ priceCents: 1999, quantity: 3 }, { priceCents: 1, quantity: 1 }])).toBe(5998);
});

describe("volume discount", () => {
  it.each([
    [49_999, 0],
    [50_000, 2_500],
    [99_999, 5_000],
    [100_000, 10_000],
  ])("a subtotal of %i cents gets %i off", (subtotal, discount) => {
    expect(calculateQuote(subtotal).discountCents).toBe(discount);
  });
});

describe("coupons", () => {
  it("SAVE10 needs a subtotal of $100", () => {
    expect(couponProblem("SAVE10", 9_999)).toBe("This coupon needs a subtotal of at least $100");
    expect(couponProblem("SAVE10", 10_000)).toBeNull();
    expect(calculateQuote(9_999, "SAVE10").discountCents).toBe(0);
    expect(calculateQuote(10_000, "SAVE10").discountCents).toBe(1_000);
  });

  it.each(["NOPE", "save10", "toString", "__proto__"])("%s does not exist", (code) => {
    expect(couponProblem(code, 50_000)).toBe("This coupon does not exist");
  });

  // Decision table: the better discount applies, and they never add up.
  it.each([
    { subtotal: 20_000, coupon: "SAVE10", percent: 10 },
    { subtotal: 60_000, coupon: null, percent: 5 },
    { subtotal: 60_000, coupon: "SAVE10", percent: 10 },
    { subtotal: 60_000, coupon: "FREESHIP", percent: 5 },
    { subtotal: 100_000, coupon: "SAVE10", percent: 10 },
  ])("$subtotal cents with coupon $coupon gets $percent%", ({ subtotal, coupon, percent }) => {
    expect(calculateQuote(subtotal, coupon).discountCents).toBe((subtotal * percent) / 100);
  });
});

describe("shipping", () => {
  it.each([
    { subtotal: 19_999, coupon: null, shipping: 1_500 },
    { subtotal: 20_000, coupon: null, shipping: 0 },
    // $200 less 10% is $180, which is below the free shipping limit.
    { subtotal: 20_000, coupon: "SAVE10", shipping: 1_500 },
    { subtotal: 100, coupon: "FREESHIP", shipping: 0 },
  ])("$subtotal cents with coupon $coupon pays $shipping", ({ subtotal, coupon, shipping }) => {
    expect(calculateQuote(subtotal, coupon).shippingCents).toBe(shipping);
  });
});

it("charges tax on goods and shipping, after the discount, rounding half a cent up", () => {
  expect(calculateQuote(10_000, "SAVE10")).toEqual({ subtotalCents: 10_000, discountCents: 1_000, shippingCents: 1_500, taxCents: 1_365, totalCents: 11_865 });
  // 13% of 150 cents is 19.5.
  expect(calculateQuote(150, "FREESHIP").taxCents).toBe(20);
});
