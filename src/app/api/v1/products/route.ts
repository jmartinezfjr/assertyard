import { productInput, productQuery } from "@/contracts";
import { adminRoute, readBody, readQuery, signedInRoute } from "@/server/http";
import { createProduct, listProducts } from "@/server/products";

export const GET = signedInRoute(async ({ request, db, user }) =>
  Response.json(await listProducts(db, user.workspaceId, readQuery(request, productQuery))),
);

export const POST = adminRoute(async ({ request, db, user }) => {
  const product = await createProduct(db, user.workspaceId, await readBody(request, productInput));
  return Response.json(product, { status: 201, headers: { Location: `/api/v1/products/${product.id}` } });
});
