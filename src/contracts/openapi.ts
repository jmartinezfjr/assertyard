import { z } from "zod";
import { BRAND } from "../lib/brand.ts";
import { VERSION } from "../lib/version.ts";
import * as contract from "./index.ts";

type Schema = z.ZodType;

export interface Endpoint {
  method: "get" | "post" | "put" | "patch" | "delete";
  path: string;
  summary: string;
  access: "public" | "signed in" | "admin";
  body?: Schema;
  query?: Schema;
  success: { status: number; schema?: Schema };
  errors: number[];
}

export const endpoints: Endpoint[] = [
  { method: "get", path: "/health", summary: "Check the app and its database", access: "public", success: { status: 200, schema: contract.health }, errors: [503] },
  { method: "get", path: "/openapi.json", summary: "Get this specification", access: "public", success: { status: 200 }, errors: [] },
  { method: "post", path: "/workspaces", summary: "Create an isolated workspace with two accounts and sample data", access: "public", success: { status: 201, schema: contract.workspace }, errors: [429] },
  { method: "post", path: "/auth/login", summary: "Start a session", access: "public", body: contract.credentials, success: { status: 200, schema: contract.session }, errors: [400, 401, 415, 422, 429] },
  { method: "post", path: "/auth/guest", summary: "Enter a new workspace without signing in", access: "public", success: { status: 201, schema: contract.session }, errors: [429] },
  { method: "post", path: "/auth/logout", summary: "End the current session", access: "signed in", success: { status: 204 }, errors: [401, 429] },
  { method: "get", path: "/auth/me", summary: "Get the signed-in user", access: "signed in", success: { status: 200, schema: contract.user }, errors: [401, 429] },
  { method: "get", path: "/products", summary: "Search, filter, sort and page products", access: "signed in", query: contract.productQuery, success: { status: 200, schema: contract.productPage }, errors: [400, 401, 429] },
  { method: "post", path: "/products", summary: "Create a product", access: "admin", body: contract.productInput, success: { status: 201, schema: contract.product }, errors: [400, 401, 403, 409, 413, 415, 422, 429] },
  { method: "get", path: "/products/{id}", summary: "Get a product", access: "signed in", success: { status: 200, schema: contract.product }, errors: [401, 404, 429] },
  { method: "put", path: "/products/{id}", summary: "Replace a product", access: "admin", body: contract.productInput, success: { status: 200, schema: contract.product }, errors: [400, 401, 403, 404, 409, 413, 415, 422, 429] },
  { method: "delete", path: "/products/{id}", summary: "Delete a product", access: "admin", success: { status: 204 }, errors: [401, 403, 404, 429] },
  { method: "get", path: "/orders", summary: "List orders. A viewer sees only their own", access: "signed in", query: contract.orderQuery, success: { status: 200, schema: contract.orderList }, errors: [400, 401, 429] },
  { method: "post", path: "/orders/quote", summary: "Calculate discount, shipping and tax without ordering", access: "signed in", body: contract.newOrder, success: { status: 200, schema: contract.quote }, errors: [400, 401, 413, 415, 422, 429] },
  { method: "post", path: "/orders", summary: "Place an order and take its products out of stock", access: "signed in", body: contract.newOrder, success: { status: 201, schema: contract.orderDetail }, errors: [400, 401, 409, 413, 415, 422, 429] },
  { method: "get", path: "/orders/{id}", summary: "Get an order with its products and history", access: "signed in", success: { status: 200, schema: contract.orderDetail }, errors: [401, 404, 429] },
  { method: "post", path: "/orders/{id}/transitions", summary: "Approve, reject, cancel or ship an order", access: "signed in", body: contract.orderTransition, success: { status: 200, schema: contract.orderDetail }, errors: [400, 401, 403, 404, 409, 413, 415, 422, 429] },
  { method: "get", path: "/users", summary: "List the users of the workspace", access: "admin", success: { status: 200, schema: contract.userList }, errors: [401, 403, 429] },
  { method: "post", path: "/users", summary: "Create a user. The answer has the password, once", access: "admin", body: contract.newUser, success: { status: 201, schema: contract.createdUser }, errors: [400, 401, 403, 409, 413, 415, 422, 429] },
  { method: "patch", path: "/users/{id}", summary: "Change a name or role, or deactivate a user", access: "admin", body: contract.userChange, success: { status: 200, schema: contract.managedUser }, errors: [400, 401, 403, 404, 409, 413, 415, 422, 429] },
  { method: "get", path: "/practice/delay", summary: "Answer after the time you choose, up to 3 seconds", access: "public", query: contract.delayQuery, success: { status: 200, schema: contract.delayResult }, errors: [400, 429] },
  { method: "get", path: "/practice/status/{code}", summary: "Answer with the status code you choose", access: "public", success: { status: 200, schema: contract.statusResult }, errors: [400, 429] },
];

const json = (schema: Schema, io: "input" | "output") => {
  const definition = z.toJSONSchema(schema, { io });
  delete definition.$schema;
  return { "application/json": { schema: definition } };
};

function queryParameters(schema: Schema) {
  const { properties = {} } = z.toJSONSchema(schema, { io: "input" });
  return Object.entries(properties).map(([name, value]) => ({ name, in: "query", required: false, schema: value }));
}

const PATH_SCHEMAS: Record<string, object> = {
  id: { type: "string", format: "uuid" },
  code: { type: "integer", minimum: 200, maximum: 599 },
};

const pathParameters = (path: string) =>
  [...path.matchAll(/\{(\w+)\}/g)].map(([, name]) => ({ name, in: "path", required: true, schema: PATH_SCHEMAS[name!] }));

export function openApiDocument() {
  const paths: Record<string, Record<string, unknown>> = {};
  for (const endpoint of endpoints) {
    const errors = endpoint.errors.map((status) => [
      status,
      status === 503
        ? { description: "Unavailable", content: json(contract.health, "output") }
        : { description: "Error", content: json(contract.apiError, "output") },
    ]);
    (paths[endpoint.path] ??= {})[endpoint.method] = {
      summary: endpoint.summary,
      ...(endpoint.access !== "public" && { security: [{ bearer: [] }, { cookie: [] }] }),
      parameters: [
        ...pathParameters(endpoint.path),
        ...(endpoint.query ? queryParameters(endpoint.query) : []),
      ],
      ...(endpoint.body && { requestBody: { required: true, content: json(endpoint.body, "input") } }),
      responses: {
        [endpoint.success.status]: {
          description: "Success",
          ...(endpoint.success.schema && { content: json(endpoint.success.schema, "output") }),
        },
        ...Object.fromEntries(errors),
      },
    };
  }
  return {
    openapi: "3.1.0",
    info: { title: `${BRAND.name} API`, version: VERSION, description: "A practice API. Workspaces are deleted two hours after their last use." },
    servers: [{ url: "/api/v1" }],
    components: {
      securitySchemes: {
        bearer: { type: "http", scheme: "bearer" },
        cookie: { type: "apiKey", in: "cookie", name: "session" },
      },
    },
    paths,
  };
}
