# Product Requirements Document (PRD) — browser-automation-x-mcp

**SDD template version:** 2

## 1. Goal and context

- **Problem:** AI agents use Playwright MCP for browser automation. Playwright MCP needs system
  libraries on Linux, and it has no control of tools, form values or hosts. The agent can type
  personal data and credentials into the transcript. A web page can misuse dangerous tools through
  prompt injection.
- **Why now:** Agents in Claude Code (VSCode, CLI, Desktop app) and in wrappers with the Claude
  Agent SDK must fill forms on real sites, also on Ubuntu servers without root.
- **Vision:** A browser automation tool for agents. It gives the browser tools, keeps user data
  and credentials away from the agent, and controls tools and hosts. It runs on each computer
  without OS installs. The implementation uses Playwright MCP and Chromium only.
- **Opacity:** The agent does not know that Playwright or a form fill exists. It sees the server
  `browser-automation-x-mcp` and the browser tools. The server fills and submits the forms that its
  plugins find itself.

## 2. Target group

- **Main users:** AI agents in Claude Code (VSCode extension, CLI, Desktop app) and in wrappers
  with the Claude Agent SDK. The person who configures the server.
- **Personas / segments:** A developer on WSL or Linux. A wrapper that runs on Ubuntu Server or
  on GitHub runners.
- **Key needs:** The same tools as Playwright MCP. No root and no OS installs. Form values from
  a vault or the configuration, never from the agent. Control of dangerous tools and of hosts.
  A log of each call.

## 3. Success criteria (metrics)

| Metric | Current state | Target |
| :-: | :-: | :-: |
| Hosts where `run.sh test` passes without root | WSL Ubuntu 24.04 | Also Ubuntu 22.04/24.04 Server and minimal images |
| Masked form values in results or log | 0 in the tests | 0 |
| Calls of disabled tools that reach Playwright MCP | 0 in the tests | 0 |

## 4. Scope

### In scope

- A stdio MCP server that forwards the tools of Playwright MCP.
- Lanes: an own browser for each agent, so that agents and sessions use the browser in parallel.
  A lane starts with the saved logins, or without them.
- A launcher for Linux and macOS with a pinned Node.js, Chromium and missing Linux
  libraries, all in the tool folder.
- Tool switches in a committed config file.
- An automatic fill and submit of the fields that plugins find on a page, with values from
  plugins: vault, a JSON object. An approval of a fill by the user (dialog or approval service). A
  discovery recorder (a plugin) that writes the fields that the user fills into its file, with the
  keys of the values. New methods to find fields are new plugins.
- Texts for the agent that do not name Playwright or the form fill.
- The access of each host (allow or deny) in one file of the config folder, with the record of opened hosts.
- A JSON Lines log of each call.
- Setup instructions for Claude Code in VSCode, the CLI, the Desktop app, the Agent SDK and Cowork.

### Out of scope (non-goals)

- An other browser tool or browser than Playwright MCP and Chromium.
- An HTTP transport for more clients at the same time.
- A network key-value-source and a pop-up for hosts that are not allowed (open items).
- Installs of OS packages.

## 5. User stories

### S-01 — Browser tools for the agent

As an agent, I use the browser tools of the server.

### S-02 — Dangerous tools are off

As a user, I disable dangerous tools, and the agent sees why a call fails.

### S-03 — Form values from the vault

As a user, I give form values from the vault or the configuration; the server fills and submits the forms that its plugins find, and the agent does not know it.

### S-04 — Discovery recorder

As a user, I fill a form one time with the discovery recorder on; it writes the fields with the keys of my values, and later runs fill the form without a manual config.

### S-05 — Agents in parallel

As a user, I run several agents and sessions that use the browser in parallel, each with the saved logins or without them.

## 6. Drivers

- **D-01** — An agent can type personal data and credentials into the transcript. The product keeps the data of the user and the credentials away from the agent.
- **D-02** — A web page can misuse dangerous tools through prompt injection. The user controls the tools and the hosts.
- **D-03** — Agents must fill forms on real sites, also on Ubuntu servers and on GitHub runners.
- **D-04** — The agent does not know that Playwright or a form fill exists.

## 7. Constraints

- **C-01** — The product runs without root and without installs of OS packages.
- **C-02** — The implementation uses only Playwright MCP and Chromium.
- **C-03** — Secrets come only from the credential store of maya-creds.
- **C-04** — The tool is a part of maya-agent-kit. It writes files only into its tool folder, the config folder and the output folder of the working folder.
- **C-05** — The product supports only Linux and macOS.

## 8. Open issues

None.
