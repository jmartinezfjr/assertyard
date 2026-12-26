import type { Metadata } from "next";
import { endpoints } from "@/contracts/openapi";

export const metadata: Metadata = { title: "API" };

const example = `# 1. Create a workspace. The answer has two accounts.
curl -X POST $SITE/api/v1/workspaces

# 2. Sign in with one of them. The answer has a token.
curl -X POST $SITE/api/v1/auth/login \\
  -H "Content-Type: application/json" \\
  -d '{"email":"...","password":"..."}'

# 3. Use the token.
curl $SITE/api/v1/products -H "Authorization: Bearer $TOKEN"`;

export default function ApiDocsPage() {
  return (
    <div className="band">
      <h1>API</h1>
      <p>
        {endpoints.length} endpoints under <code>/api/v1</code>. Import the <a href="/api/v1/openapi.json">OpenAPI file</a> into Postman or any
        other client to get every field and rule.
      </p>
      <h2>Start here</h2>
      <pre tabIndex={0}>{example}</pre>
      <h2>Endpoints</h2>
      <div className="scroll" role="region" aria-label="Endpoints" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">Endpoint</th>
              <th scope="col">What it does</th>
              <th scope="col">Who can use it</th>
              <th scope="col">Success</th>
              <th scope="col">Errors</th>
            </tr>
          </thead>
          <tbody>
            {endpoints.map(({ method, path, summary, access, success, errors }) => (
              <tr key={method + path}>
                <th scope="row">
                  <code>
                    {method.toUpperCase()} {path}
                  </code>
                </th>
                <td>{summary}</td>
                <td>{{ public: "Anyone", "signed in": "Signed-in users", admin: "Admins" }[access]}</td>
                <td>{success.status}</td>
                <td>{errors.join(", ") || "None"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
