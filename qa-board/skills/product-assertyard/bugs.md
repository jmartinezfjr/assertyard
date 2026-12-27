# Past bugs

| Fact | Source | Checked |
|---|---|---|
| The right password was accepted after ten failed sign-ins. Test the limit with the right password too | AB#262 | 2026-12-26 |
| Sign-ins sent at the same time passed the limit of ten errors. Test a limit also with requests that arrive together | AB#468 | 2026-12-26 |
| The fix of that limit refused a right password that arrived with another one, after some mistakes. Test a limit also with requests that must be accepted | AB#504 | 2026-12-26 |
| The message of a blocked account did not say to wait, or for how long. Ask a person what they understood | AB#505 | 2026-12-26 |
| An automatic update to TypeScript 7 broke the lint check. An update of a tool needs the whole pipeline | AB#257 | 2026-12-26 |
| The public report was not published because one level had no results. Open the report after a change in the pipeline | AB#258 | 2026-12-26 |
| The smoke test did not run after a deploy. After a change in the workflows, check that each one really started | AB#260 | 2026-12-26 |
| A branch with a slash in its name was deployed. After a change in the hosting, check what is deployed and what is not | AB#261 | 2026-12-26 |
