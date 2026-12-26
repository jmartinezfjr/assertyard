import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; form-action 'self'" },
];

const config: NextConfig = {
  poweredByHeader: false,
  // Without this, `next dev` writes files in the repository.
  agentRules: false,
  serverExternalPackages: ["@electric-sql/pglite"],
  headers: async () => [{ source: "/(.*)", headers: securityHeaders }],
};

export default config;
