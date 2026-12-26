"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { LIMITS, type OrderDetail, type Product } from "@/contracts";
import { formatPrice } from "@/lib/money";
import { calculateQuote, couponProblem, subtotalOf } from "@/lib/pricing";
import { Field } from "./field";
import { Totals } from "./totals";
import { useHydrated } from "./use-hydrated";
import { useSave } from "./use-save";

export function Shop({ products }: { products: Product[] }) {
  const hydrated = useHydrated();
  const router = useRouter();
  const { busy, message, save } = useSave();
  const [cart, setCart] = useState<Record<string, number>>({});
  const [coupon, setCoupon] = useState("");
  const [couponError, setCouponError] = useState("");

  const lines = products.flatMap((product) => (cart[product.id] ? [{ ...product, quantity: cart[product.id]! }] : []));
  const subtotal = subtotalOf(lines);
  // Taking products out of the cart can leave a coupon below its minimum.
  const activeProblem = coupon && couponProblem(coupon, subtotal);

  const maximum = (product: Product) => Math.min(product.stock, LIMITS.quantity);
  const setQuantity = (id: string, quantity: number) => setCart((current) => ({ ...current, [id]: quantity }));

  function applyCoupon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("coupon")).trim().toUpperCase();
    const problem = code ? couponProblem(code, subtotal) : "Enter a coupon";
    setCouponError(problem ?? "");
    setCoupon(problem ? "" : code);
  }

  async function placeOrder() {
    const order = await save<OrderDetail>("POST", "/orders", {
      lines: lines.map(({ id, quantity }) => ({ productId: id, quantity })),
      ...(coupon && { coupon }),
    });
    if (!order) return;
    router.push(`/orders/${order.data.id}`);
    router.refresh();
  }

  return (
    <div className="shop">
      <section aria-labelledby="catalog-title">
        <h2 id="catalog-title">Choose products</h2>
        <ul className="catalog">
          {products.map((product) => (
            <li key={product.id}>
              <div>
                <h3>{product.name}</h3>
                <p>
                  {formatPrice(product.priceCents)}, {product.stock ? `${product.stock} in stock` : "out of stock"}
                </p>
              </div>
              <button
                type="button"
                className="outline"
                aria-label={`Add ${product.name}`}
                disabled={!hydrated || (cart[product.id] ?? 0) >= maximum(product)}
                onClick={() => setQuantity(product.id, (cart[product.id] ?? 0) + 1)}
              >
                Add
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="cart-title" className="panel cart">
        <h2 id="cart-title">Cart</h2>
        {lines.length === 0 ? (
          <p>Your cart is empty. Add a product to see the total.</p>
        ) : (
          <>
            <ul className="lines" aria-label="Products in the cart">
              {lines.map((line) => (
                <li key={line.id}>
                  <span>{line.name}</span>
                  <select aria-label={`Quantity of ${line.name}`} value={line.quantity} onChange={(event) => setQuantity(line.id, Number(event.target.value))}>
                    {Array.from({ length: maximum(line) }, (_, index) => (
                      <option key={index}>{index + 1}</option>
                    ))}
                  </select>
                  <button type="button" className="quiet" aria-label={`Remove ${line.name}`} onClick={() => setQuantity(line.id, 0)}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
            <form method="post" className="coupon" onSubmit={applyCoupon} noValidate>
              <Field label="Coupon" name="coupon" hint="Try SAVE10 or FREESHIP" error={couponError || activeProblem || undefined} />
              <button type="submit" className="outline">
                Apply
              </button>
            </form>
            {coupon && !activeProblem && <p role="status">{coupon} applied</p>}
            <Totals quote={calculateQuote(subtotal, coupon)} />
            {message && (
              <p role="alert" className="alert">
                {message}
              </p>
            )}
            <button type="button" onClick={placeOrder} disabled={busy || Boolean(activeProblem)}>
              Place order
            </button>
          </>
        )}
      </section>
    </div>
  );
}
