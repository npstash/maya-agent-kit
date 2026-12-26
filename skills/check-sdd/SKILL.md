---
name: check-sdd
description: Check the SDD documents of a project - the template form, the IDs, the maps between the documents, the paths of the diagrams and the files - with the checker of sdd-templates. Use when the user asks, e.g. "check the SDD of X", "is the SDD of X consistent", and before a commit that changes a file in an `sdd/` folder.
---

# Check the SDD of a project

Use the tool [sdd-templates](../../tools/sdd-templates/README.md). The README gives the findings of
each command.

- `TOOL` is `tools/sdd-templates` next to the `skills/` folder of this skill. The skill folder can be
  a link, so resolve it: `TOOL="$(realpath <skill folder>)/../../tools/sdd-templates"`.

## Steps

1. Run `$TOOL/run.sh check-trace <project>/sdd`.
2. Run `$TOOL/run.sh check-diagrams` with each file of `<project>/sdd` that has a diagram.
3. For each `error` line: correct the document. If the document is correct and the finding is
   wrong, do not change the document: tell the user the line and the reason.
4. For each `verify` line: do the check that the line names. Read the section, the code or the
   state of the issue. Correct what is wrong.
5. Run the two commands again after a correction.
6. Report to the user: the count of the errors of each group, each error that stays with its
   reason, and the result of each `verify` line.

## Rules

- Change a document only as the rule for the SDD documents permits. An entry that needs the
  consent of the user is not a correction: propose it.
- Do not change a document only to remove a finding.
