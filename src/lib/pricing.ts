/** The rules that decide what an order costs. Everything is in cents. */

export const PRICING = {
  volume: [
    { from: 100_000, percent: 10 },
    { from: 50_000, percent: 5 },
  ],
  coupons: {
    SAVE10: { percent: 10, minimum: 10_000, freeShipping: false },
    FREESHIP: { percent: 0, minimum: 0, freeShipping: true },
  },
  shipping: 1_500,
  freeShippingFrom: 20_000,
  taxPercent: 13,
} as const;

export interface Quote {
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
}

type Coupon = (typeof PRICING.coupons)[keyof typeof PRICING.coupons];

const percentOf = (cents: number, percent: number) => Math.round((cents * percent) / 100);

const findCoupon = (code: string): Coupon | undefined =>
  Object.hasOwn(PRICING.coupons, code) ? PRICING.coupons[code as keyof typeof PRICING.coupons] : undefined;

export const subtotalOf = (lines: { priceCents: number; quantity: number }[]) =>
  lines.reduce((sum, { priceCents, quantity }) => sum + priceCents * quantity, 0);

/** Why a coupon cannot be used, or null when it can. */
export function couponProblem(code: string, subtotalCents: number): string | null {
  const coupon = findCoupon(code);
  if (!coupon) return "This coupon does not exist";
  if (subtotalCents < coupon.minimum) return `This coupon needs a subtotal of at least $${coupon.minimum / 100}`;
  return null;
}

export function calculateQuote(subtotalCents: number, couponCode?: string | null): Quote {
  const usable = couponCode && !couponProblem(couponCode, subtotalCents);
  const coupon = usable ? findCoupon(couponCode) : undefined;
  const volumePercent = PRICING.volume.find(({ from }) => subtotalCents >= from)?.percent ?? 0;

  // Discounts do not add up. The customer gets the better one.
  const discountCents = percentOf(subtotalCents, Math.max(volumePercent, coupon?.percent ?? 0));
  const goods = subtotalCents - discountCents;
  const shippingCents = coupon?.freeShipping || goods >= PRICING.freeShippingFrom ? 0 : PRICING.shipping;
  const taxCents = percentOf(goods + shippingCents, PRICING.taxPercent);
  return { subtotalCents, discountCents, shippingCents, taxCents, totalCents: goods + shippingCents + taxCents };
}
