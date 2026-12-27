# The bug for the developer

A developer who was not here must see the bug in a few minutes, without asking anything. Do this for each failure of the product, in the version or old. A failure of the environment or of the test is not a bug: say how to correct it.

## 1. A script that repeats it

Make a new script for the bug, not a copy of all your tests: the shortest way that still fails. Save it as `evidence/scripts/B1.mjs`.

- It needs only what the project has, or nothing. It receives the address as an argument.
- It creates its own data and accounts, and never uses production.
- At the end it prints expected and actual, and says `BUG` or `FIXED`. It leaves with an error while the bug exists, so the developer uses the same script to check the fix.
- If the bug does not happen every time, the script repeats it and prints how many times it failed.

Run it from the start, at least twice, and save what it printed as `evidence/B1.txt`. Run it also on the old version, when it is easy to have: this proves if the bug is new.

Some bugs have no script, such as a text that a person did not understand. Then write why in `noScript`.

## 2. The cause and a suggested fix

Find the cause as in [cause.md](cause.md). Then think about the fix as the developer would:

- Suggest the smallest change that removes the cause, not the symptom. Show the lines before and after when it is short.
- Say what else uses that code and what the change can break.
- Say which test would have found it, at the lowest level that can fail for the same reason.
- If you can, prove the fix in a copy of the code outside the project, such as a `git worktree`, and run the script and the tests there. Say if you did it. Then remove the copy. **Never change the code of the product.**
- If you do not know a good fix, say so in `noFix`, with what you would look at next. A guess with a confident tone costs the developer more time than no suggestion.

## 3. Write it

Add it to `bugs.json` in the session folder:

```json
{
  "bugs": [
    {
      "id": "B1",
      "scenario": "S2",
      "title": "What a person notices, and when",
      "severity": "medium",
      "environment": "Test environment, Chrome 143, empty database",
      "frequency": "10 of 10 attempts",
      "steps": ["One action in each step, from the start"],
      "expected": "What must happen, and the rule that says it",
      "actual": "What happened, with the exact message or value",
      "evidence": ["evidence/S2.png"],
      "script": "evidence/scripts/B1.mjs",
      "run": "node B1.mjs http://localhost:3000",
      "output": "evidence/B1.txt",
      "cause": "Why it happens, in words that a person can follow",
      "proved": true,
      "proof": "What was changed or measured, and how the result changed",
      "where": ["src/file.ts:42"],
      "fix": "What to change, and how",
      "fixRisk": "What else the change can affect, and what must stay the same",
      "fixTest": "The test to write: level, data and the exact value"
    }
  ]
}
```

Leave out `proved` when the cause is only probable, and say in `proof` what is missing. Without a script, use `noScript`. Without a fix, use `noFix`.

Run **check**. It writes `bugs/B1.md`: the text of the item, with the script and what it printed inside it, so the item is complete even without the files.

## 4. Create it

Look for the same bug in the backlog and in the known bugs of the product. Then show the person the text and the files to attach, and wait. **They decide if it is created.** After a yes, create it with the tool of the backlog that this conversation has, link it to its item, and attach the script, the output and the pictures. If the tool cannot attach files, give the list, with a link to each one.
