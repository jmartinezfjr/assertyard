import { formatPrice } from "@/lib/money";
import type { Quote } from "@/lib/pricing";

export function Totals({ quote }: { quote: Quote }) {
  return (
    <dl className="totals">
      <dt>Subtotal</dt>
      <dd data-testid="subtotal">{formatPrice(quote.subtotalCents)}</dd>
      <dt>Discount</dt>
      <dd data-testid="discount">{quote.discountCents ? `-${formatPrice(quote.discountCents)}` : formatPrice(0)}</dd>
      <dt>Shipping</dt>
      <dd data-testid="shipping">{quote.shippingCents ? formatPrice(quote.shippingCents) : "Free"}</dd>
      <dt>Tax (13%)</dt>
      <dd data-testid="tax">{formatPrice(quote.taxCents)}</dd>
      <dt className="total">Total</dt>
      <dd className="total" data-testid="total">
        {formatPrice(quote.totalCents)}
      </dd>
    </dl>
  );
}
