# Close the session

## 1. What to automate

Write `automation.json` in the session folder, with one proposal for each scenario that was tested:

```json
{
  "proposals": [
    {
      "scenario": "S1",
      "decision": "automate",
      "reason": "Why this is the best choice",
      "level": "integration",
      "prepare": ["What must exist before the test"],
      "script": ["What the test does, one action in each line"],
      "checks": ["The exact value that it compares"]
    },
    { "scenario": "S2", "decision": "exists", "reason": "What it already proves", "test": "tests/file.spec.ts > name of the test in the code" },
    {
      "scenario": "S7",
      "decision": "manual",
      "reason": "Why a person is really necessary",
      "limits": "What an automated test could still cover, and what it could not",
      "prepare": ["What the person needs before the test"]
    }
  ]
}
```

- `automate` is the normal choice. Use the lowest level that can fail for the same reason: `unit`, `integration`, `api` or `e2e`. Write the script so that somebody who was not here can automate it.
- `exists`: open the test and check that it would fail with this problem. The same name is not enough.
- `manual`: only when a person must judge, or when automating costs more than it gives. "It is difficult" is not a reason. The scenario becomes a manual test case, with its steps and what is expected.

## 2. Notes for the documentation

For a new feature, or a rule that changed, write `documentation.md` in the session folder:

| What is true | Kind | Proof |
|---|---|---|
| One sentence for the person who will use it | rule, screen, limit or message | Scenario, item or file that proves it |

A rule that nobody confirmed is a question of the plan, not a row here.

## 3. Release notes

Write `release-notes.md` in the session folder: the text that you suggest for this version. Use the format, the language and the order of the last release notes of the product. With none, use a short summary, the changes, the known problems and what to do before the update.

- Write what a person who uses the product will notice, and not what changed in the code.
- Promise only what a test confirmed. If a scenario showed something else, correct the sentence.
- **Known problems** has each failure that is still open, with its item in the backlog, how to work around it, and if it is new in this version. A failure with no item yet is written without a number, and you say so to the person.
- Leave out what helps an attacker, such as how to pass a limit that is not corrected yet.
- If the version already has published notes, say what you would correct in them and why.

It is a suggestion. The person decides what is published, and where.

## 4. Check and finish

Run **check**, then **status**, which writes `results.md`, and **check-document** with every page and evidence of the session. Correct what they report. Stop what you started, by its process id, and delete only the data that you created.

Tell the person, in this order: what failed and its cause, **what was not proved on the screen, with the reason and the other proof**, what nobody tested, the questions that need an answer, and what to automate first. Say if you would release this version, and what would change your mind. Say it only here: before the last round, it can still change. Show the text of the release notes in the answer.

Then ask what comes next, as in [route.md](route.md), with the option that you recommend first:

- create the bugs that are not in the backlog yet, from `bugs/`, after you show their text. Each one has its script, its cause and a suggested fix, as in [bug.md](bug.md)
- change or use the release notes
- keep what was learned about the product: `/qa:learn-product <session>`
