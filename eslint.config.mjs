import next from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

const config = [
  ...next,
  ...typescript,
  { ignores: [".next/", "coverage/", "playwright-report/", "test-results/", "results/", "reports/", "site/", "qa-sessions/", "next-env.d.ts"] },
  {
    // Playwright fixtures receive a callback named `use`, which is not a React hook.
    files: ["tests/**"],
    rules: { "react-hooks/rules-of-hooks": "off" },
  },
];

export default config;
