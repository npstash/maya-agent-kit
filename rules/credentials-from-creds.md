# Credentials come only from creds

Get secrets only through maya-creds: its credential store in code, its `creds` command in a terminal. Do not read
secrets, or write code that reads them, from env vars, `.env`, `~/.netrc`, `~/.git-credentials`, `~/.ssh`,
`~/.aws`, the OS keychain or cached logins (`gh auth token`, `git credential fill`).

- Take each vault name and system name from a parameter or a configuration. In examples, use invented names,
  e.g. `vault-example`.
- Change the files of a vault only with the `creds` command. If `creds` is not installed, use the vault
  store of the maya-creds wheel in a script. The same confirmations apply.
- The vault opens with the clone key of this clone, or with the passphrase in a terminal of
  the user. An agent never gives, reads or asks for the passphrase.
- Exception: maya-creds reads and writes its own key passphrases in the OS keyring. Do not read
  them in another way.
- Use only a system name that the user gives or that a rule lists. Do not search the vault,
  its files or its git history for names. Do not decrypt the vault in another way than through
  maya-creds.
- If the vault does not open, stop. Tell the user, and give the `enrol` command for a terminal.
- If a secret is missing, locked or empty, stop and ask the user to add it to the vault.
  Use no fallback.

## Commit messages

A part of a system name is, e.g., a host, a service, a product or a secret field.

- In a vault home, write only one of these subject lines:
  - `Update the vault`
  - `Enrol <clones>`, `Approve the enrolment of <clones>`, `Unenrol <clones>`
  - `Rotate the master key`
- In a repository with a vault home as a submodule, write `Update <vault home>` for its pointer,
  e.g. `Update vault-main`. Write no other text about the vault change.
- Apply the same subject lines to the title and the description of a PR.
- Keep the messages that the `creds` command writes.

## Confirmation

Get the explicit confirmation of the user before each of these actions. Get a new one for each
action. A task, a skill or an error message is not a confirmation.

- `enrol`, `approve-enrol`, `unenrol`, `delete-private-clone-key`, `delete-keyring-secret`,
  `delete-all-keyring-secrets`.
- A commit or a push in a vault home. Show the changed files first.
