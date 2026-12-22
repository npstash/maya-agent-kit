---
name: credentials
description: Get a username, password, token or other secret for an external system (GitHub, Jira, an API, a database...) from the vault, through a script that uses the credential store of maya-creds. Also enrol this clone into the vault, approve a request of another clone, unenrol this clone, and manage keys and systems with the creds command. Use it each time a task must authenticate, before env vars, ~/.netrc, gh auth, a keychain, or a request to the user. Triggers - "credentials for X", "token for X", "log in to X", "authenticate against X", "API key", "enrol this clone", "approve the clone", "unenrol this clone", 401/403 errors.
---

# Credentials

maya-creds is the only source of secrets. It has two parts:

- The **credential store**: the Python library `maya_creds`, in the wheel `maya-creds`. A script reads secrets
  through it.
- The command **`creds`**: the vault CLI, from the apt package `maya-creds`. It changes the vault, the keys and
  the recipients. Run `creds --help` and `creds <verb> --help` for the options.
- The **vault store**: the class `maya_creds.vault.store.Store` of the wheel. Use it in a script when `creds` is
  not installed, e.g. in a container with no root access (section 1).

Never take a secret from the environment of the machine.

- The **vault home** is a separate folder with the vault files: a repository `vault-<name>` in `vaults/`.
- Each `creds` command needs `--vault vault-<name>`, or `--vault-home <vault home>`, before the verb. The
  commands below leave it out. `--vault` searches `vaults/<name>` from the working folder upwards.
- Use the vault that the user gives, or that a rule lists. If you have none, ask. Without an option,
  `creds` stops and gives the vaults that it finds.

The rule of the repository about credentials tells which commands, commits and pushes need
the confirmation of the user. It applies to each step below.

## 1. What you can do, and what the user does

This clone opens the vault only with a **clone key**. You have no terminal, so you can never
give the passphrase. Do not ask for it.

| You run these | The user runs these in a terminal |
| --- | --- |
| `enrol` (it writes a request), `approve-enrol`, `unenrol`, `refresh-inf`, `recipients`, `delete-private-clone-key`, `edit`, `sync`, `get-system`, `set-system`, `delete-system`, `rename-system`, `rename-secret`, `copy-system` and `move-system` (a clone key opens the two vaults), `list-keyring-secrets`, `delete-keyring-secret`, `delete-all-keyring-secrets` | `list-systems`, `create-vault`, `enrol` with the passphrase (self-enrolment), `push-enrol`, `rotate-master-key`, `unenrol-and-rotate-master-key`, `change-passphrase`, `copy-system` and `move-system` (a vault does not open) |

For a command in the right column, give the user the full command, e.g.
`creds --vault vault-example unenrol-and-rotate-master-key old-laptop`. Then wait.

Do not run `get-secret` to see or to pass a secret. Use a script (section 3).

### Without the `creds` command

Check with `command -v creds`. If `creds` is not installed, do the actions of the left column in a script with
the vault store of the wheel. Do not install `creds` without the confirmation of the user.

1. Make the venv of the script as in section 3, step 1.
2. Open the vault home with the clone key: `store = Store(vault_home=<vault home>)`, then `store.open()`.
3. Call the method of the action, e.g. `store.set_system(system=<name>, secrets={<key>: <value>})`,
   `store.edit(systems=[<name>])` and `store.sync()`. Commit the vault home as for `creds`.
4. Give the vault home, the system names and the values as arguments. Give a secret value only on the
   stdin of the script. Do not print a secret value or the returned credential.

## 2. System names

Only `list-systems` lists the systems. It needs the passphrase: you cannot run it. Use only a
system name that the user gives or that a rule lists, with the exact spelling.

- Do not guess names. Do not look for names in `vault.json`, `access.log`, git history or
  other files.
- Do not decrypt the vault in another way than through maya-creds.
- To see the URL, the secret names and the authority info of a named system:
  `creds get-system "<name>"`. It shows no values.

## 3. Use a secret in a script

**Never write a secret value into the transcript, a log or a file.** Get secrets only in a
script, through the credential store. The script uses the secret and does not print it.

1. Make a venv for the script in its project, e.g. `.local_assets/<task>/.venv` for scratch work.
   Install the pinned wheel of the release into it:
   `pip install "maya-creds @ https://github.com/npstash/maya-creds/releases/download/maya-creds-v<version>/maya_creds-<version>-py3-none-any.whl"`.
2. Give the vault name and the system name to the script as arguments or configuration. Do not
   write them into the code.
3. Run the script in the workspace. The store searches `vaults/<vault>` from the working folder upwards.

```python
from maya_creds import CredentialStoreFactory, SecretNotFoundError

store = CredentialStoreFactory.default()          # one store in each process
with store.preload() as preload:                  # one preload in each process
    preload.read(vault=args.vault, system=args.system, key="token")
token = store.get_secret(vault=args.vault, system=args.system, key="token")
```

- `store.get_credential(vault=..., system=...)` gives all secrets of a system as an immutable map, the
  username included.
- A second store or a second preload in the same process raises `CredentialStoreError`.
- A missing secret raises `SecretNotFoundError`. Its message gives the reason of each source. Its `reasons`
  give each reason as a `SourceMiss` with a `MissKind`.
- Each read from the vault writes a line into `access.log` of the vault home.
- The project README of maya-creds gives the full API.

For a command-line tool that needs a token, run it from the script, e.g.
`subprocess.run(["gh", "pr", "list"], env={**os.environ, "GH_TOKEN": token})`.

## 4. Enrol, approve, unenrol, keys

Read [clone-keys.md](clone-keys.md) only for one of these tasks: enrol this clone, approve a
request of another clone, unenrol a clone, or manage the key passphrases in the OS keyring.

## 5. Errors

For each error: stop and ask. Do not use an env var or a file of the machine instead.

| Error | Cause | Action |
| --- | --- | --- |
| `SecretNotFoundError` with an `enrol` command, or `no way to open the vault` | The vault home exists, and no clone key of this clone opens it. | Stop. Give the user the `enrol` command. See [clone-keys.md](clone-keys.md). |
| `SecretNotFoundError`: no vault home | No `vaults/<vault>` above the working folder. | Run the script in the workspace, or ask the user for the vault. |
| `SecretNotFoundError`: no system, secret key or value | The system or the secret key is not in the vault, or the value is empty. | Ask the user for the exact name, or ask the user to add the secret. Do not try other names. |
| `CredentialStoreError` about one store or one preload | The process made a second store or a second preload. | Make one store and one preload in the script. |
| `... is still enrolled ...` | `delete-private-clone-key` before the push of `unenrol`. | Commit and push the vault home first. |
| `more than one recipient` | This clone has more key files in the vault home. | Show the names and ask which one. |
| `Skipped keys: ...` | A key file is from another machine, or its keyring entry is missing. | Tell the user. Enrol again with a new name if the user agrees. |
| `unknown system 'X'` | `creds` has no entry with this exact name. | Ask the user for the exact name, or ask the user to add the system. |
| `give the vault with --vault NAME ...` | No vault option. | Give `--vault` with the vault that the user gives. |
| `vault-<name> is not found ...` | `creds` found no folder of this vault. | Run `creds` in the workspace, or give `--vault-home`. |
| `recipient name 'X' is taken` | Another clone has this name. | Enrol with no name, or with another name. |
| `this command needs the master passphrase` | The command needs the passphrase. | Give the user the command to run in a terminal. |

## Add or change a system

Do this only when the user asks, with the names that the user gives.

1. `creds edit "<name>" ...` writes an edit file for each system and prints its path.
   The secret values in the file are empty.
2. Give the paths to the user. The user writes the secret values into the files. Never write a
   secret value yourself, unless the user gives it in the task.
3. When the user tells you, run `creds sync`. It applies the files and deletes them.
4. Commit the vault home, with the confirmation of the user. The pre-commit hook stops a
   commit of an edit file, a key file or the access log.

A script can set one secret that it has in memory, e.g. a new token: `creds set-system "<name>"
--secret-file <key>=/dev/stdin`, with the value on the stdin of `creds`. Do not use `--secret KEY=VALUE`:
the value goes into the command line. The project README of maya-creds gives the rules of the edit file.

After `delete-system`, `move-system` or `sync`, `creds` can print `recommended: ... Rotate the
master key` with a command. Give the user this message and the command. Do not run the command.

Rotation of the master key does not protect secrets committed under the old key. Tell the
user to change those at the source system.
