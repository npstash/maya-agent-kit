# tools/ssh-remote — remote Linux machines over SSH

Run commands on a remote Linux machine, and copy files to and from it. The credentials
come from the credential store of [maya-creds](https://github.com/npstash/maya-creds).

## Commands

```bash
run.sh exec --system NAME [--sudo --sudo-system NAME] -- CMD ...   # run CMD; the exit code is that of CMD
run.sh upload --system NAME LOCAL REMOTE [--sudo --sudo-system NAME]   # copy a local file to the host
run.sh download --system NAME REMOTE LOCAL                         # copy a file from the host
run.sh --vault NAME ...                                            # the vault, e.g. vault-main; necessary
```

- `exec` writes the stdout and the stderr of the remote command.
- One argument after `--` is a shell command line, e.g. `-- 'ls | wc -l'`. More arguments
  are quoted one by one.
- `--system` and `--sudo-system` give the exact names of the vault systems. See "Vault entries".
- The store finds the vault `vaults/<NAME>` from the working folder upwards. Thus run the tool in the repository
  that holds the vault.

## Vault entries

| System | Secrets | Example |
| --- | --- | --- |
| SSH system, with `url` `ssh://HOST[:PORT]` | `username`, `password`, `host_key_fingerprint` | `NUC15 SSH in LAN` |
| sudo system (optional) | `username`, `password` | `NUC15 SUDO` |

- The tool does not search the vault. The user gives the exact system names.
- `--sudo` needs `--sudo-system NAME`.
- `host_key_fingerprint` is the SHA256 fingerprint of the host key, e.g. `SHA256:+DiY3wvvV6TuJJhbpZisF/zLDA0zPMSvHdkr4UvCOqU`.
  Get it on the host itself: `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`. Copy the part that starts with `SHA256:`.

## Security

- The passwords go only to the SSH login and to the stdin of `sudo`. They are not in a
  command line, an environment variable, a file or the output.
- The tool logs in only with the password. It does not use SSH keys or an SSH agent.
- The tool accepts only the host key with the `host_key_fingerprint` of the SSH system.
  Without this secret, the tool does not connect. For a different host key, the tool stops
  and shows both fingerprints.

## sudo

- `--sudo` runs the command as root with `sudo -- sh -c CMD`.
- sudo asks for the password of the SSH user. The sudo system holds that password.
- The tool first runs `sudo -n true`. If sudo needs no password, the tool sends no
  password. Else it runs `sudo -k -S` and writes the password to the stdin of sudo.
- With a password, the remote command cannot read stdin.
- `upload --sudo` copies the file to `/tmp` on the host. Then it runs `cat` with sudo
  into the target, and deletes the temporary file. An existing target keeps its owner and mode.

## Build

`run.sh` makes `.venv/` from `requirements.txt` and adds `src/` to `PYTHONPATH`. The requirements pin
the wheel of maya-creds by the URL of its release.

## Tests

`run.sh test`. The tests use one fake store of maya-creds for the whole test process.

## Source layout

- [src/sshremote.py](src/sshremote.py)
