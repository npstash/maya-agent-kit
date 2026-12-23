---
name: github
description: Run gh, or git against GitHub, with the token from the vault, in a clone where gh has no login - issues, pull requests, CI state, fetch, push. Use it before gh auth login, a token in an environment variable, or an own script. Triggers - "create an issue", "open a PR", "push the branch", "check the CI", "gh says not logged in", "git push asks for a password".
---

# GitHub with the token from the vault

Use the [github tool](../../tools/github/README.md).

- `TOOL` is `tools/github` next to the `skills/` folder of this skill. The skill folder can be a link, so
  resolve it: `TOOL="$(realpath <skill folder>)/../../tools/github"`.

## Steps

1. Get the vault and the exact name of the GitHub system from a rule, or ask the user. Do not search the vault.
2. Go into the folder of the repository.
3. If the repository is not below the repository that holds the vault, add `--vault-start <folder>` to each command
   of the tool. `<folder>` is the repository that holds the vault, or a folder below it.
4. Run `$TOOL/run.sh --vault <vault> --system "<system>" gh ARGS`, e.g. `gh pr checks 12`.
5. For `fetch`, `push`, `pull --ff-only` and `clone`, run `$TOOL/run.sh --vault <vault> --system "<system>" git ARGS`.
   Run each other git command, e.g. `commit`, without the tool.

## Errors

For each error: stop and tell the user.

| Error | Action |
| --- | --- |
| `no source gives the system ...` | Ask the user for the exact system name. Do not try other names. |
| `the vault home does not open` | This clone is not enrolled in the vault. Give the `enrol` command of the error to the user. |
| `HTTP 403`, `Resource not accessible` | The token has no right for this repository or action. Ask the user for a different system. |
