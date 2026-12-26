import { productInput } from "@/contracts";
import { adminRoute, readBody, signedInRoute } from "@/server/http";
import { deleteProduct, getProduct, updateProduct } from "@/server/products";

export const GET = signedInRoute(async ({ db, user, params }) => Response.json(await getProduct(db, user.workspaceId, params.id!)));

export const PUT = adminRoute(async ({ request, db, user, params }) =>
  Response.json(await updateProduct(db, user.workspaceId, params.id!, await readBody(request, productInput))),
);

export const DELETE = adminRoute(async ({ db, user, params }) => {
  await deleteProduct(db, user.workspaceId, params.id!);
  return new Response(null, { status: 204 });
});
