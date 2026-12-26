"use client";

import type { FormEvent } from "react";
import { CATEGORIES, fieldErrors, productInput, type Product } from "@/contracts";
import { parsePrice, priceToInput } from "@/lib/money";
import { Dialog } from "./dialog";
import { Field } from "./field";
import { useSave } from "./use-save";

interface DialogProps {
  onClose: () => void;
  onDone: (message: string) => void;
}

export function ProductDialog({ product, onClose, onDone }: DialogProps & { product?: Product }) {
  const { busy, message, errors, setErrors, save } = useSave();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name)).trim();
    const input = productInput.safeParse({
      name: text("name"),
      sku: text("sku").toUpperCase(),
      category: text("category"),
      priceCents: parsePrice(text("priceCents")) ?? Number.NaN,
      stock: /^\d+$/.test(text("stock")) ? Number(text("stock")) : Number.NaN,
    });
    setErrors(input.success ? {} : fieldErrors(input.error));
    if (!input.success) return;
    const saved = product
      ? await save("PUT", `/products/${product.id}`, input.data)
      : await save("POST", "/products", input.data);
    if (saved) onDone(product ? `${input.data.name} was updated` : `${input.data.name} was created`);
  }

  return (
    <Dialog title={product ? "Edit product" : "New product"} onClose={onClose}>
      <form method="post" onSubmit={submit} noValidate>
        <Field label="Name" name="name" defaultValue={product?.name} error={errors.name} />
        <Field label="SKU" name="sku" defaultValue={product?.sku} error={errors.sku} hint="3 to 20 letters, numbers or hyphens" />
        <Field label="Category" name="category" defaultValue={product?.category ?? ""} error={errors.category}>
          <option value="">Choose one</option>
          {CATEGORIES.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </Field>
        <div className="pair">
          <Field label="Price" name="priceCents" inputMode="decimal" defaultValue={product && priceToInput(product.priceCents)} error={errors.priceCents} />
          <Field label="Stock" name="stock" inputMode="numeric" defaultValue={product?.stock} error={errors.stock} />
        </div>
        {message && (
          <p role="alert" className="alert">
            {message}
          </p>
        )}
        <div className="buttons">
          <button type="button" className="quiet" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" disabled={busy}>
            Save product
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export function DeleteDialog({ product, onClose, onDone }: DialogProps & { product: Product }) {
  const { busy, message, save } = useSave();

  async function remove() {
    if (await save("DELETE", `/products/${product.id}`)) onDone(`${product.name} was deleted`);
  }

  return (
    <Dialog title={`Delete ${product.name}?`} onClose={onClose}>
      <p>This cannot be undone.</p>
      {message && (
        <p role="alert" className="alert">
          {message}
        </p>
      )}
      <div className="buttons">
        <button type="button" className="quiet" onClick={onClose}>
          Keep product
        </button>
        <button type="button" className="danger" onClick={remove} disabled={busy}>
          Delete product
        </button>
      </div>
    </Dialog>
  );
}
