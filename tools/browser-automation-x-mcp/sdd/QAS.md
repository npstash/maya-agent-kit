# Quality Attribute Scenarios (QAS) — browser-automation-x-mcp

**SDD template version:** 2

---

## QAS-001 — Portable start on Ubuntu

- **Quality attribute:** Portability
- **Source of stimulus:** A user without root
- **Stimulus:** Runs `run.sh install`, then `run.sh test`
- **Environment:** Ubuntu 22.04 or 24.04 (desktop, WSL, server, minimal image, GitHub runner), no
  Chromium libraries, no fonts, maybe no apt package lists
- **Artifact:** The start script of the tool
- **Response:** The start script gets Node.js, Chromium, the missing libraries and fonts into the tool
  folder. The tests pass.
- **Response measure:** 0 OS packages installed, 0 files written outside the repository and the
  temp folder of the OS, 0 test failures

## QAS-002 — No masked value reaches the client

- **Quality attribute:** Security (confidentiality)
- **Source of stimulus:** The agent
- **Stimulus:** Opens a page with a classified field, then reads the page (snapshot, evaluate)
- **Environment:** Normal operation
- **Artifact:** The form fill, the results and the log of the server
- **Response:** The server fills and submits the form, and replaces each masked value with MASK in
  each result and log line.
- **Response measure:** 0 occurrences of a masked value in the results and the log

## QAS-006 — The user sees each opened host

- **Quality attribute:** Auditability
- **Source of stimulus:** The agent, a web page, or the user in the browser
- **Stimulus:** A page of an allowed host loads
- **Environment:** Normal operation, RECORD_HOSTS is `true`
- **Artifact:** The host list of the config folder (`hosts.json`)
- **Response:** The server adds the root domain of the host to the host list with the access `allow`,
  at once. An entry that the list has stays. The user reads the list and moves the hosts to the
  allowed and the denied hosts.
- **Response measure:** 100 % of the root domains of the loaded pages of allowed hosts are in the
  host list; 0 changed entries of the user

---

## Scenario register

| ID | Attribute | Measure |
| :-: | :-: | :-: |
| QAS-001 | Portability | 0 OS installs, 0 failures |
| QAS-002 | Security | 0 masked values visible |
| QAS-006 | Auditability | 100 % of the opened root domains in the host list |

## PRD map

| PRD entry | Scenarios |
| --- | --- |
| S-01 | none |
| S-02 | none |
| S-03 | QAS-002 |
| S-04 | none |
| S-05 | none |
| D-01 | QAS-002 |
| D-02 | QAS-006 |
| D-03 | QAS-001 |
| D-04 | none |
| C-01 | QAS-001 |
| C-02 | none |
| C-03 | none |
| C-04 | QAS-001 |
| C-05 | none |

## Open issues

- **QAS-OI-01** — [#11](https://github.com/npstash/maya-agent-kit/issues/11): the proof of QAS-001 in clean Ubuntu 22.04 and 24.04 containers.

## Default values

RECORD_HOSTS and MASK are in the SRS.
