import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const alias = { "@": fileURLToPath(new URL("./src", import.meta.url)) };

export default defineConfig({
  test: {
    coverage: {
      provider: "v8",
      include: ["src/lib/**", "src/contracts/**", "src/server/**"],
      exclude: ["src/lib/api-client.ts", "src/server/current-user.ts", "src/server/qa-board.ts"], // Browser and page code, covered by the E2E tests.
      reporter: ["text", "html", "json-summary"],
    },
    projects: [
      { resolve: { alias }, test: { name: "unit", include: ["src/**/*.test.ts", "tests/unit/**/*.test.ts"] } },
      {
        resolve: { alias },
        test: { name: "integration", include: ["tests/integration/**/*.test.ts"], // Files share the database when it is a real Postgres, so they take turns there.
          fileParallelism: !process.env.DATABASE_URL, testTimeout: 15_000, hookTimeout: 30_000 },
      },
    ],
  },
});
