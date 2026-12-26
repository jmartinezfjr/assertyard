import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { endpoints, openApiDocument } from "./openapi";

const root = path.join(process.cwd(), "src/app/api/v1");

function implemented(): string[] {
  return readdirSync(root, { recursive: true, encoding: "utf8" })
    .filter((file) => path.basename(file) === "route.ts")
    .flatMap((file) => {
      const url = `/${path.dirname(file).replaceAll("\\", "/")}`.replace(/\[(\w+)\]/g, "{$1}");
      const source = readFileSync(path.join(root, file), "utf8");
      return [...source.matchAll(/export (?:const|(?:async )?function) (GET|POST|PUT|PATCH|DELETE)\b/g)].map((match) => `${match[1]} ${url}`);
    });
}

it("documents exactly the endpoints that exist", () => {
  const documented = endpoints.map(({ method, path: url }) => `${method.toUpperCase()} ${url}`);
  expect(documented.toSorted()).toEqual(implemented().toSorted());
});

it("describes the product body with its limits", () => {
  const { requestBody } = openApiDocument().paths["/products"]!.post as { requestBody: { content: Record<string, { schema: unknown }> } };
  expect(requestBody.content["application/json"]!.schema).toMatchObject({
    required: ["name", "sku", "category", "priceCents", "stock"],
    additionalProperties: false,
    properties: { priceCents: { type: "integer", minimum: 1, maximum: 1_000_000 }, stock: { minimum: 0, maximum: 9999 } },
  });
});
