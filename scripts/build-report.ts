// Joins the results of every level into one static page, published on GitHub Pages.
import { existsSync } from "node:fs";
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";

import { BRAND } from "../src/lib/brand.ts";

interface Row {
  level: string;
  passed: number;
  failed: number;
  flaky: number;
  seconds: number;
  link?: string;
}

const read = async (file: string) => JSON.parse(await readFile(file, "utf8"));

async function vitestRow(level: string, file: string): Promise<Row> {
  const result = await read(file);
  const files: { startTime: number; endTime: number }[] = result.testResults;
  const milliseconds = files.reduce((sum, { startTime, endTime }) => sum + endTime - startTime, 0);
  return { level, passed: result.numPassedTests, failed: result.numFailedTests, flaky: 0, seconds: milliseconds / 1000 };
}

async function playwrightRow(level: string, suite: string): Promise<Row> {
  const { stats } = await read(`results/${suite}.json`);
  return { level, passed: stats.expected, failed: stats.unexpected, flaky: stats.flaky, seconds: stats.duration / 1000, link: `${suite}/index.html` };
}

const rows = [
  await vitestRow("Unit", "results/unit.json"),
  await vitestRow("Integration", "results/integration.json"),
  await playwrightRow("API", "api"),
  await playwrightRow("End to end", "e2e"),
];
const coverage = (await read("coverage/coverage-summary.json")).total;
const total = rows.reduce((sum, row) => sum + row.passed + row.failed + row.flaky, 0);
const failed = rows.reduce((sum, row) => sum + row.failed, 0);
const { GITHUB_SERVER_URL, GITHUB_REPOSITORY, GITHUB_SHA, GITHUB_RUN_ID } = process.env;
const repo = GITHUB_REPOSITORY && `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}`;

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>${BRAND.name} test report</title>
<style>
:root{color-scheme:light dark;--ink:light-dark(#15181c,#f1f3f5);--line:light-dark(#d9dde2,#343a42)}
body{margin:0;background:light-dark(#fff,#15181c);color:var(--ink);font:16px/1.55 system-ui,sans-serif}
header,main{padding:36px max(16px,calc((100% - 860px)/2))}
header{background:${BRAND.graphite};color:#fff;border-bottom:8px solid ${failed ? "#b4231c" : BRAND.yellow}}
h1{font-size:clamp(32px,6vw,52px);line-height:1.05;letter-spacing:-.02em;margin:0 0 12px}
p{margin:0 0 12px}a{color:inherit}.scroll{overflow-x:auto}
table{border-collapse:collapse;width:100%;margin-bottom:28px}
th,td{padding:12px 16px 12px 0;text-align:right;border-bottom:1px solid var(--line);font-variant-numeric:tabular-nums}
th:first-child{text-align:left}
</style>
</head>
<body>
<header>
<h1>${failed ? `${failed} of ${total} tests failed` : `All ${total} tests passed`}</h1>
<p>${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC${repo ? `, commit <a href="${repo}/commit/${GITHUB_SHA}">${GITHUB_SHA?.slice(0, 7)}</a>, <a href="${repo}/actions/runs/${GITHUB_RUN_ID}">pipeline run</a>` : ""}</p>
</header>
<main>
<div class="scroll"><table>
<thead><tr><th>Level</th><th>Passed</th><th>Failed</th><th>Flaky</th><th>Time</th></tr></thead>
<tbody>
${rows
  .map(
    ({ level, passed, failed, flaky, seconds, link }) =>
      `<tr><th>${link ? `<a href="${link}">${level}</a>` : level}</th><td>${passed}</td><td>${failed}</td><td>${flaky}</td><td>${seconds.toFixed(1)} s</td></tr>`,
  )
  .join("\n")}
</tbody></table></div>
<p>Unit and integration tests cover <a href="coverage/index.html">${coverage.lines.pct}% of the server lines and ${coverage.branches.pct}% of the branches</a>. This shows code that no test reaches. It does not measure quality.</p>
<p>A flaky test failed and then passed when repeated. Each one is treated as a bug.</p>
${repo ? `<p>The <a href="${repo}/tree/test-history">test history</a> keeps the result of each test in every run, also the ones that failed.</p>` : ""}
</main>
</body>
</html>
`;

await mkdir("site", { recursive: true });
await writeFile("site/index.html", html);
await cp("coverage", "site/coverage", { recursive: true });
for (const suite of ["api", "e2e"]) {
  if (existsSync(`reports/${suite}`)) await cp(`reports/${suite}`, `site/${suite}`, { recursive: true });
}
console.log(`Report ready in site/ (${total} tests, ${failed} failed)`);
