# Roadmap

## Next

1. **Publish.** GitHub, Neon, Vercel, GitHub Pages.
2. **Azure Boards.** Full backlog in the Scrum process: Epics, Features, PBIs with acceptance criteria, Tasks and Bugs. Commits and pull requests linked with `AB#number`.
3. **Bug mode.** The pipeline turns on known defects, one at a time, and shows that the tests catch each one. This proves that the suite works, not only that it is green.

## Later

- Exchange rates page, with a stubbed external service
- Notifications page, with a mocked external service
- XML import
- Reports page, with visual regression tests
- Performance tests with k6, run against a local copy
- Firefox and WebKit in the pipeline
- History of the metrics in the public report
- Smaller Azure Pipelines version, started by hand
- Power BI report from the Azure Boards data

## QA board, after everything above is stable

A web page with skills for the daily work of a QA analyst:

- Compare branches and list what needs testing, based on what changed in the code
- Check whether a change does what its card asks, or fixes the bug as expected
- Other quality activities, each one as a separate skill

Azure Test Plans is not part of the project.
