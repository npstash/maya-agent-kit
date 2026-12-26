# Quality Attribute Scenarios (QAS) — [system name]

**SDD template version:** 2

<!-- guide -->
The explicit non-functional requirements of the system, as quality attribute scenarios in the ADD (SEI) format. Each scenario is measurable and testable. This document refers only to PRD. One exception: a scenario can use a default value that SRS defines. Then refer to SRS in the section "Default values".

Add a scenario only with the explicit consent of the user.

- When you propose a scenario, propose the driver or the constraint of PRD that it relates to. If only a story implies the quality, propose a driver for it.
- Propose a scenario only if it needs an architecture choice, and a different choice breaks its measure.
- Do not write a scenario that each design meets with no effort, e.g. the time of a simple action in normal conditions.
- Do not write a scenario that only coding discipline, a library or a deployment setting meets.
- Write a required behaviour as a requirement, not as a scenario.

## How to read a scenario

- **Source of stimulus:** who or what causes the event
- **Stimulus:** what occurs
- **Environment:** the conditions (normal load, failure, peak)
- **Artifact:** the system, or the part of it that the stimulus reaches, in the words of the user. Do not name a container or a component.
- **Response:** what the system does
- **Response measure:** the measurable threshold of success
<!-- /guide -->

## Terms

<!-- guide -->
A term is a name that the project gives to a thing, a role, a state or a concept. It is a term only if a reader does not know it from general language. An item that a section of this document defines is not a term, e.g. a scenario or a default value.

Define each term one time only: in the first document of the project that uses it. For the terms, the order of the documents is PRD, SRS, QAS, DESIGN, TRACE, STP. Do not define here what an earlier document defines.
<!-- /guide -->

- **[term]:** [definition]

---

## QAS-001 — [name]

- **Quality attribute:**
- **Source of stimulus:**
- **Stimulus:**
- **Environment:**
- **Artifact:**
- **Response:**
- **Response measure:**

<!-- guide -->
### Example (filled in)

- **Quality attribute:** Performance
- **Source of stimulus:** End user
- **Stimulus:** Sends a read request
- **Environment:** Normal load, 1000 concurrent users
- **Artifact:** The system
- **Response:** The system returns a response
- **Response measure:** p95 < READ_LATENCY_MAX
<!-- /guide -->

---

## Scenario register

| ID | Attribute | Measure |
| :-: | :-: | :-: |
| QAS-001 | | |

## PRD map

<!-- guide -->
List each driver and each constraint of PRD with the scenarios that relate to it. Write only IDs. An entry without a scenario gets "none". Each scenario is in a minimum of one row.
<!-- /guide -->

| PRD entry | Scenarios |
| --- | --- |
| D-01 | QAS-001 |
| C-01 | none |

## Open issues

<!-- guide -->
An entry links its GitHub issue. In a project without GitHub issues, it holds the text.
<!-- /guide -->

- **QAS-OI-01** — [#issue or text]

## Default values

| Name | Default | Unit | Configuration key | Meaning |
| --- | --- | --- | --- | --- |
| [NAME] | [value] | [unit] | [key] | [meaning] |
