# Working with the person

## Guide

- Give one scenario at a time: where to go, what to do and what must happen. For a screen, use its address from the knowledge of the product.
- **Prepare what they need before you ask**: the page open, the account, the data. Say which one to use and where to find it. The person does not know the accounts of the test as you do.
- Use the time of the person's computer, not UTC.
- Do not say what you expect them to feel. For a question such as "is it clear?", ask what they understood.
- For a rule, give the source. **When no document answers, say that you do not know**, add the question to `questions` in `plan.json`, and test what the product does today.
- The person signs in and types passwords and codes.

## Receive

People write in the way that is easy for them: "ok", a screenshot, a piece of a log, "it did something strange".

1. Find which scenario it belongs to. If it belongs to none, add one with `"exploratory": true`.
2. Compare it with what was expected, and say the difference. A screenshot can show another problem that the person did not see. Tell them.
3. Write `evidence/S7.md` with their words, what the picture shows, the time and the environment. If the report needs the picture, ask them to save it in the `evidence` folder. Private data must be covered before that.
4. Record it with **result**, `--by person` and `--screen`, because they saw it. If they tested in another way, use `--no-screen` with the reason. Never record a result that the person did not give. "I think it worked" is a question, not a result.
5. In the same answer, give their next scenario of this round. If the round ended, offer the next ones, as in [route.md](route.md).

If it failed, say at once what you are going to look at, and let the person continue with another scenario.
