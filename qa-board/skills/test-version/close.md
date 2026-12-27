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

## 3. Check and finish

Run **check**, then **status**, which writes `results.md`, and **check-document** with every page and evidence of the session. Correct what they report. Stop what you started, by its process id, and delete only the data that you created.

Tell the person, in this order: what failed and its cause, **what was not proved on the screen, with the reason and the other proof**, what nobody tested, the questions that need an answer, and what to automate first. Say if you would release this version, and what would change your mind. The person decides.
