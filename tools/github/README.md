# tools/github — gh and git with the token of a vault

Run `gh`, or `git` against GitHub, with the token of a vault system. Use it in a clone where `gh` has no login.
The token comes from the credential store of [maya-creds](https://github.com/npstash/maya-creds).

## Commands

```bash
run.sh --vault NAME --system NAME [--vault-start FOLDER] gh ARGS ...     # e.g. gh pr list
run.sh --vault NAME --system NAME [--vault-start FOLDER] git ARGS ...    # e.g. git push origin my-branch
```

- The command runs in the working folder. The exit code is that of `gh` or `git`.
- `--system` gives the exact name of the vault system. The system holds the token in the secret `token`.
- The store finds the vault `vaults/<NAME>` from a start folder upwards. The start folder is `--vault-start`, else
  the working folder. Thus the working folder can be outside the repository that holds the vault.
- `git` uses HTTPS also for a remote with an SSH address. The configuration of the clone does not change.
- `git` does not read the configuration of the user, e.g. the name and the e-mail. Use the tool for the commands
  that use the network: `fetch`, `push`, `pull --ff-only`, `clone`, `ls-remote`. Do not commit with it.
- A forced `git push` does not start when the new head has no common history with the branch on the remote. Such a
  push closes an open pull request of the branch, and GitHub does not open it again.
- The tool needs `gh` and `git` on the computer.

## Security

- Only the started program gets the token, in `GH_TOKEN` of its environment. Its child processes get it too,
  e.g. a git hook.
- The token is not in a command line, a file or the output.

## Tests

`run.sh test`. The tests use the fake store of maya-creds and need no network.

## Source layout

- [src/vault_github.py](src/vault_github.py)
