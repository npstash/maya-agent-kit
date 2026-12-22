---
name: credentials
description: Get a username, password, token or other secret for an external system (GitHub, Jira, an API, a database...) from the vault, through a script that uses the credential store of maya-creds. Also enrol this clone into the vault, approve a request of another clone, unenrol this clone, and manage keys and systems with the creds command. Use it each time a task must authenticate, before env vars, ~/.netrc, gh auth, a keychain, or a request to the user. Triggers - "credentials for X", "token for X", "log in to X", "authenticate against X", "API key", "enrol this clone", "approve the clone", "unenrol this clone", 401/403 errors.
---

Find the folder of the kit maya-agent-kit in this workspace: the folder with an `AGENTS.md` that has
the title maya-agent-kit. Read `skills/credentials/SKILL.md` in it and follow it.
