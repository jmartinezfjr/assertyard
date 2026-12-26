import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CATEGORIES, productQuery } from "@/contracts";
import { GuestEntry } from "@/components/guest-entry";
import { ProductTable } from "@/components/product-table";
import { currentVisitor } from "@/server/current-user";
import { getDb } from "@/server/db";
import { listProducts } from "@/server/products";

export const metadata: Metadata = { title: "Products" };

const sorts = [
  ["name", "Name, A to Z"],
  ["-name", "Name, Z to A"],
  ["price", "Price, low to high"],
  ["-price", "Price, high to low"],
  ["stock", "Stock, low to high"],
  ["-stock", "Stock, high to low"],
];

type Search = Promise<Record<string, string | string[] | undefined>>;

export default async function ProductsPage({ searchParams }: { searchParams: Search }) {
  const { user, ended } = await currentVisitor();
  if (!user) {
    return (
      <div className="band">
        <h1>Products</h1>
        <GuestEntry ended={ended} />
      </div>
    );
  }

  const { search, category, sort, page } = await searchParams;
  const wanted = Object.fromEntries(Object.entries({ search, category, sort, page }).filter(([, value]) => value));
  const parsed = productQuery.safeParse(wanted);
  // A mistyped address shows the full list instead of an error.
  const query = parsed.success ? parsed.data : productQuery.parse({});
  const result = await listProducts(await getDb(), user.workspaceId, query);
  const pages = Math.max(1, Math.ceil(result.total / query.pageSize));
  // Deleting the last item of the last page would otherwise leave an empty page.
  if (query.page > pages) redirect(pageLink(pages));

  function pageLink(target: number) {
    const params = new URLSearchParams({ sort: query.sort, page: String(target) });
    if (query.search) params.set("search", query.search);
    if (query.category) params.set("category", query.category);
    return `/products?${params}`;
  }

  return (
    <div className="band">
      <h1>Products</h1>
      {user.role === "viewer" && <p>You can look around. Only admins can change products.</p>}

      <form className="filters" action="/products" role="search" key={JSON.stringify(query)}>
        <div className="field">
          <label htmlFor="search">Search by name or SKU</label>
          <input id="search" name="search" type="search" defaultValue={query.search} />
        </div>
        <div className="field">
          <label htmlFor="category">Category</label>
          <select id="category" name="category" defaultValue={query.category ?? ""}>
            <option value="">All</option>
            {CATEGORIES.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="sort">Sort by</label>
          <select id="sort" name="sort" defaultValue={query.sort}>
            {sorts.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="outline">
          Apply
        </button>
      </form>

      <ProductTable
        products={result.items}
        canEdit={user.role === "admin"}
        emptyText={query.search || query.category ? "No products match these filters." : "There are no products yet."}
      />

      <nav className="pages" aria-label="Pages">
        <p>
          {result.total} {result.total === 1 ? "product" : "products"}, page {query.page} of {pages}
        </p>
        {query.page > 1 && <Link href={pageLink(query.page - 1)}>Previous</Link>}
        {query.page < pages && <Link href={pageLink(query.page + 1)}>Next</Link>}
      </nav>
    </div>
  );
}
