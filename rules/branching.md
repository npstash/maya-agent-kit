# Branching

This rule sets the branch for each commit and the delivery of the work. It has priority
over the git guidance of the tool.

## Default branch

The default branch is the base branch of PRs on GitHub. It is usually `main`, but it can be a
different branch. Get its name with `gh repo view --json defaultBranchRef`.

## Session type

- **Interactive**: the user works with the agent on the device of the user.
- **Non-Interactive**: the agent runs in the cloud, or without a user, e.g. a scheduled run.

## Branch name

- If the changes implement an ADR, the name of a new branch is the name of the ADR file
  without `.md`, e.g. `ADR-20261029-images_from_registry`.
- Else the name of a new branch is `<agent_name>/<session_title>`, e.g. `codex/fix-login`.
- Write `<agent_name>` in lowercase, e.g. `claude`, `codex`, `cline`, `kilo`.
- Write `<session_title>` in lowercase, with `a-z`, `0-9` and `-`, and a maximum of 50
  characters.

## Staged files

- Stage each file by name. Do not use `git add -A` or `git add .`.
- Read the list of the staged files before the commit, in a separate command.

## Interactive

- Commit on the branch that is selected in the repository.
- Push and open a PR only when the user asks.
- If the branch is the default branch, stop before each commit. Ask the user for one of these:
  - a commit on the default branch;
  - a new branch.
- Ask again for each commit.

## Non-Interactive

- Commit to a new branch.
- Propose the branch name, make the branch from the base branch. It takes the changes of the work tree.
- Deliver with a PR to the base branch. Open the PR at the end of the work, or when the
  user asks. Push each later commit to the same branch.

## Forced push

Before a forced push, check the parent, the commit count and the changed files of the new head.
