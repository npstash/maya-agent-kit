# Task tracking

Open work is an open task, a plan, a postponed item, a follow-up or a known defect that nobody fixes now.

## Where to keep open work

- Find if the repository that owns the work has GitHub issues. Read its `origin` remote. Then run
  `gh repo view <owner>/<repo> --json hasIssuesEnabled`.
- If the remote is not on GitHub, or `gh` fails, the repository has no GitHub issues.
- If the repository has GitHub issues, propose an issue. Give the title and the body. Create the issue
  only with the confirmation of the user.
- If the repository has no GitHub issues, or the user rejects the issue, propose file-based tracking.
  Use one file for open work in the project. Use the file only with the confirmation of the user.
- When the work of an issue is done, propose to close the issue. Give a link to the commit or the PR.

## Choice of the user

- Keep the choice of the user for the session: an issue, the file or no record.
- Apply the choice to all later open work of the same repository. Do not ask again.
- Ask again for a different repository.

## Runs without a user

- If the repository has GitHub issues, create the issue. Give its link in the final output of the run.
- If the repository has no GitHub issues, write into a TODO file. List the open work in the final output of the run.
