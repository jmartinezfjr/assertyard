# QA board

AI skills for the work of a QA analyst, from the analysis of a branch to what was learned. Each skill is a file with the steps that a good analyst follows, so the whole team works the same way. The scripts check what the agent writes, so a gap is found by code and not by luck.

| Skill | What it delivers |
|---|---|
| [analyse-branch](skills/analyse-branch/SKILL.md) | What to test, with the risk and the change behind each item |
| [plan-tests](skills/plan-tests/SKILL.md) | A plan split between the agent and the person, and the tasks to create |
| [test-version](skills/test-version/SKILL.md) | A companion for the tests: it suggests a route and the person chooses, it does its own tests and guides the person, and it ends with what to automate and the release notes |
| [check-document](skills/check-document/SKILL.md) | Paths, emails, passwords and tokens that must leave a document |
| [learn-product](skills/learn-product/SKILL.md) | New facts about a product, for a person to approve |
| [product-assertyard](skills/product-assertyard/SKILL.md) | What is known about Assertyard. The other skills load it |

## See the board

Open [assertyard.vercel.app/qa-board](https://assertyard.vercel.app/qa-board), or run it on your computer:

```bash
npm run dev     # then open http://localhost:3000/qa-board
```

The local page also lists your test sessions, to continue from one. The live page cannot see them, so there you give the link or the file.

## Use the skills

They need [Claude Code](https://code.claude.com/docs), Git and Node 24.

```bash
claude --plugin-dir ./qa-board
```

To use them in another project, install them from this repository:

```text
/plugin install qa --marketplace jmartinezfjr/assertyard
```

The plugin has no version number, so each change in this repository is an update. To receive it, use `/plugin marketplace update assertyard`, or turn on the automatic update of the marketplace in `/plugin`.

On the board, fill in the fields of a skill and choose **Open in Claude**. The [Claude app](https://claude.com/download) opens a new conversation with everything written, and you send it. Each click opens another conversation, so several skills can run at the same time. The page never asks for a password or a key.

The board asks only for what it cannot know:

| Step | It asks for | It finds alone |
|---|---|---|
| Find what to test | The main branch and the new branch. Each one is a name, a link in the repository, a pull request or a folder of the project | The product, the version, the exact commits, and a copy of the code when the link is of another repository |
| Plan the tests | The analysis: one from the list, or the link of its page | The session and its branches |
| Test with a companion | The plan, from the list, and where the version is running | The rest is in the session |

Without the app, the command is at the end of the form. For example: `/qa:analyse-branch main feature/versions`.

## A test session is a folder

The work of a version lives in `qa-sessions/<product>-<version>`, so another conversation or another person can continue it. Git ignores this folder, because screenshots can have private data.

| File | What it has |
|---|---|
| `session.json` | The product, the version and the two branches |
| `analysis.json`, `analysis.md` | Impacts, and the changed files that need no test |
| `plan.json`, `plan.md` | Scenarios, who tests each one and why |
| `tasks.md` | The tasks to create in the backlog, after a person approves them |
| `results.jsonl` | One line for each result, with who tested, the evidence and the origin of a failure. A retest is a new line |
| `results.md` | The results for a person to read. It starts with what was not proved on the screen, and why |
| `automation.json`, `automation.md` | What to automate, with a script, and the manual test cases, with the reason and the limits |
| `release-notes.md` | The suggested notes of the version, with the problems that are still open |
| `documentation.md` | What is now true about the product, with its proof |
| `bugs.json`, `bugs/` | One page for each bug, ready for a developer: steps, a script that repeats it, what it printed, the cause and a suggested fix |
| `evidence/` | Screenshots, answers and logs |
| `evidence/scripts/` | Every script that the agent used |
| `decisions.md` | Who decided what, and why |

`node qa-board/scripts/session.ts check <folder>` refuses:

- a changed file that no impact and no reason mentions
- an impact that points to a file that did not change, or that has no scenario
- a backlog item with no test of its own and no reason for that

It also refuses a failure that does not say where it comes from, a failure of the product with no bug that a developer can repeat, a result of the agent with no script and no reason, a tested scenario with no decision about its automation, an automated test that is not in the code, a result that does not say if it was proved on the screen, a result with no evidence, or with a local path, an email or a password in the evidence.

## Add a skill

1. Copy the folder of a skill and keep the same sections. The page is made from them.
2. Choose its stage: analyse, plan, prepare, test, report, release or learn.
3. Keep the line that tells the agent to read [rules.md](rules.md). The rules of the team are only there. A skill that tests also uses [checks.md](checks.md): security, accessibility and speed.
4. Run `npm run test:unit`. It names what is missing.

## Known limits

- The link of a pull request works for GitHub and GitLab. For Azure DevOps and Bitbucket, use the link of the branch.
- A copy of another repository stays in `qa-sessions/code`. Delete it when the tests are over.
- The check of a document finds patterns, not meaning. Names of people and what is inside pictures need a person.
- The scripts prove that the analysis is complete, not that it is right. Next, the [known defects](../docs/test-strategy.md#do-the-tests-notice-a-bug) will measure how many problems it finds.
