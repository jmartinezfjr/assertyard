---
name: check-document
description: Looks for local paths, emails, passwords, tokens and personal data in a document before other people read it. Use before a report, a note or a page is attached, sent or published.
argument-hint: "[file]"
arguments: file
allowed-tools: Read Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/check-document.ts" *)
metadata:
  stage: report
---

# Check a document before sharing it

## Use it when

- A report is ready to be attached to a task or to a release
- A text was copied from a log, a terminal or a conversation

## Fields

- `file`: File to check, for example `report.md`

## Needs

- A text file, such as Markdown, HTML, CSV or a log. For a PDF, use the file that it was made from
- Node 24

## Delivers

- The line and the kind of each problem, without repeating the value
- What still needs a person: names, and what is inside the pictures

## Example

The output of a lint check was going to be used as evidence. The skill refused it, because line 2 had the folder of the user's computer. The report of the same session had nothing to correct.

## Rules of the team

**Before step 1, read the whole file `${CLAUDE_PLUGIN_ROOT}/rules.md`.** Its rules apply to every step. If you cannot read it, stop and say so.

The person sent: `/qa:check-document $ARGUMENTS`

## Steps

1. Run the check. It does not change the file:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/check-document.ts" "$file"
   ```

2. Read the text too. Look for what a pattern cannot find: names of people and customers, internal addresses, and statements with no evidence.
3. Open each picture of the document and look for visible data that should be masked.
4. Give the list of problems by line. Do not write the value that you found, not even in your answer. If it is a real password or token, say that it must be changed, because it may already have been seen.
5. Offer the corrected text. If something was found, the document is **not ready to share**. Run the check again after the correction.
