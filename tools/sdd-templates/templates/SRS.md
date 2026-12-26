# Software Requirements Specification (SRS)

**SDD template version:** 2

<!-- guide -->
The required behaviour of the system: how the system behaves, not how it is built. Write one requirement for each behaviour that the user asks for. A requirement states the behaviour, not if the code has it. Keep each requirement short. This document refers only to PRD.
<!-- /guide -->

**Requirement format:** [EARS | Structured]

<!-- guide -->
## How to write a requirement

- Use only the requirement format of the project. Write one requirement as its format section says.
- [system] is the system, or a part of it that the user knows by name.
- Group the requirements by feature. A feature can contain features. Use a maximum of two levels.
- Do not state a log line: a level, the name of an event or the text of a line. Exceptions: an audit record, a log that is a feature for the user, and a line that an interface or a manual procedure reads.

### Format: EARS

- Write one sentence in the EARS pattern. Use the pattern that fits:
  - **Always:** The [system] shall [response].
  - **Event:** When [trigger], the [system] shall [response].
  - **State:** While [state], the [system] shall [response].
  - **Unwanted:** If [condition], then the [system] shall [response].
  - **Option:** Where [feature], the [system] shall [response].
- Add Given / When / Then examples only if the sentence is not sufficient.

Example:

#### REQ-010 — Retry failed upload

When an upload fails, the system shall retry it RETRY_COUNT (3) times, then notify the user.

- Given: the network is down · When: the user uploads a file · Then: RETRY_COUNT (3) retries, then an error message

### Format: Structured

Write the fields in this order. Only **Basic Flow** is necessary. Omit a field that does not apply.

- **Pre-condition:** a state or an option that must be true.
- **Trigger:** the event that starts the behaviour. Without a trigger, the behaviour always applies.
- **Basic Flow:** one or more sentences "The [system] shall [response]." Use numbered steps when the order is important. Add a short explanation if necessary.
- **Alternative Flow:** [condition] → [response]. Write one item for each valid variant of the Basic Flow. An item can refer to a step, e.g. "Step 2: …".
- **Exception Flow:** [condition] → [response]. Write one item for each error or failure.
- **Post-condition:** the state after the behaviour. Write it only if a test needs it and the flows do not show it.

Example:

#### REQ-010 — Retry failed upload

- **Pre-condition:** The user is logged in.
- **Trigger:** An upload fails.
- **Basic Flow:** The system shall retry the upload a maximum of RETRY_COUNT (3) times.
- **Alternative Flow:** The upload succeeds at a retry → the system stops the retries.
- **Exception Flow:** All retries fail → the system shows an error message to the user.
- **Post-condition:** The file is on the server, or the user knows that the upload failed.
<!-- /guide -->

## Terms

<!-- guide -->
A term is a name that the project gives to a thing, a role, a state or a concept. It is a term only if a reader does not know it from general language. An item that a section of this document defines is not a term, e.g. a requirement or a default value.

Define each term one time only: in the first document of the project that uses it. For the terms, the order of the documents is PRD, SRS, QAS, DESIGN, TRACE, STP. Do not define here what an earlier document defines.
<!-- /guide -->

- **[term]:** [definition]

---

## 1. [feature A]

### 1.1 [feature A1]

#### REQ-001 — [short name]

[requirement in the format of the project]

#### REQ-002 — [short name]

[requirement in the format of the project]

## 2. [feature B]

#### REQ-003 — [short name]

[requirement in the format of the project]

---

## User interface

<!-- guide -->
Describe each view of the user interface. A view is a screen, a window, a chat channel or a menu. Describe what the user sees and does, not the platform. Give the platform only in "Realization".
<!-- /guide -->

### UI-01 — [view name]

- **Purpose:** [what the user does in this view]
- **Shows:** [the information in the view]
- **Actions:** [user action → response of the system; REQ IDs]
- **Feedback:** [how the system confirms an action or reports an error]
- **Realization:** [the platform element, e.g. a screen of the app, a Discord channel]

---

## PRD map

<!-- guide -->
List each story and each driver of PRD with the requirements and the UI entries that give its behaviour. Write only IDs. An entry without a requirement gets "none". The row "no PRD entry" holds each requirement and each UI entry that belongs to no story and no driver. Each requirement and each UI entry is in a minimum of one row.
<!-- /guide -->

| PRD entry | Requirements |
| --- | --- |
| S-01 | REQ-001, REQ-002, UI-01 |
| D-01 | none |
| no PRD entry | REQ-003 |

---

## Open issues

<!-- guide -->
An entry links its GitHub issue. In a project without GitHub issues, it holds the text.
<!-- /guide -->

- **SRS-OI-01** — [#issue or text]

---

## Default values

| Name | Default | Unit | Configuration key | Meaning |
| --- | --- | --- | --- | --- |
| [NAME] | [value] | [unit] | [key] | [meaning] |

<!-- guide -->
Example:

| Name | Default | Unit | Configuration key | Meaning |
| --- | --- | --- | --- | --- |
| RETRY_COUNT | 3 | — | upload.retries | Retries of a failed upload |
<!-- /guide -->
