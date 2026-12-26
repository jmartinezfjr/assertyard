"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Product } from "@/contracts";
import { formatPrice } from "@/lib/money";
import { DeleteDialog, ProductDialog } from "./product-dialogs";
import { useHydrated } from "./use-hydrated";

type Open = { kind: "form"; product?: Product } | { kind: "delete"; product: Product } | null;

export function ProductTable({ products, canEdit, emptyText }: { products: Product[]; canEdit: boolean; emptyText: string }) {
  const hydrated = useHydrated();
  const router = useRouter();
  const [open, setOpen] = useState<Open>(null);
  const [message, setMessage] = useState("");

  function done(text: string) {
    setOpen(null);
    setMessage(text);
    router.refresh();
  }

  function show(next: Open) {
    setMessage("");
    setOpen(next);
  }

  return (
    <>
      <div className="toolbar">
        <p role="status">{message}</p>
        {canEdit && (
          <button type="button" onClick={() => show({ kind: "form" })} disabled={!hydrated}>
            <Plus size={18} aria-hidden="true" />
            New product
          </button>
        )}
      </div>

      {products.length === 0 ? (
        <p className="empty">{emptyText}</p>
      ) : (
        <div className="scroll" role="region" aria-label="Product list" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">SKU</th>
                <th scope="col">Category</th>
                <th scope="col" className="number">Price</th>
                <th scope="col" className="number">Stock</th>
                {canEdit && <th scope="col">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <th scope="row">{product.name}</th>
                  <td>{product.sku}</td>
                  <td>{product.category}</td>
                  <td className="number">{formatPrice(product.priceCents)}</td>
                  <td className="number">{product.stock === 0 ? <span className="out">Out of stock</span> : product.stock}</td>
                  {canEdit && (
                    <td className="actions">
                      <button type="button" className="quiet" aria-label={`Edit ${product.name}`} disabled={!hydrated} onClick={() => show({ kind: "form", product })}>
                        Edit
                      </button>
                      <button type="button" className="quiet" aria-label={`Delete ${product.name}`} disabled={!hydrated} onClick={() => show({ kind: "delete", product })}>
                        Delete
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {open?.kind === "form" && <ProductDialog product={open.product} onClose={() => setOpen(null)} onDone={done} />}
      {open?.kind === "delete" && <DeleteDialog product={open.product} onClose={() => setOpen(null)} onDone={done} />}
    </>
  );
}
