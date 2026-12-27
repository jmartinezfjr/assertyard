# Find the cause

1. **Repeat it.** With the same data and steps, does it always fail, sometimes or only once? If you cannot repeat it, say so and keep what the person sent.
2. **Make it small.** Remove steps until you have the shortest way that still fails.
3. **Say where it comes from.** This is the `--origin` of the result:

   | Origin | How to know |
   |---|---|
   | `version` | It fails here and works in the old version, or the changed code explains it |
   | `old` | It also fails in the old version. It is a real problem, but this version did not bring it |
   | `environment` | A setting, a service or the data of this environment. It works in another one |
   | `test` | The step, the data or what was expected is wrong. The product is right |
   | `unknown` | You could not prove any of them. Say what you tried |

4. **Look at the code.** Follow the message, the request or the value to the line that decides it. Then see who changed it and why: `git blame`, and `git log -S "text"` for the commit that brought it.
5. **Separate proof from guess.** "Proved" needs a file and line, and a test that shows it: change one thing and the result changes. Everything else is "probable", with what is missing to prove it.
6. **Look around.** Where else is the same code used? The same problem can be on another screen.

Before you propose a new bug, look for the same one in the backlog and in the known bugs of the product. Show the text of the bug and wait: the person decides if it is created.

The bug has: steps, expected, actual, version, environment, how often, cause with proof, evidence, and which test would have found it.
