# Product Requirements Document (PRD) — [system name]

**SDD template version:** 2

<!-- guide -->
What the product is and why. This document does not refer to another SDD document. Change it only through a pull request.

Give each story, driver and constraint an ID. Add one only with the explicit consent of the user.

In a service SDD, write only "Terms" and sections 1, 4, 6, 7 and 8. Delete the other sections and keep the section numbers.
<!-- /guide -->

## Terms

<!-- guide -->
A term is a name that the project gives to a thing, a role, a state or a concept. It is a term only if a reader does not know it from general language. An item that a section of this document defines is not a term, e.g. a story or a driver.

Define each term one time only: in the first document of the project that uses it. For the terms, the order of the documents is PRD, SRS, QAS, DESIGN, TRACE, STP.
<!-- /guide -->

- **[term]:** [definition]

## 1. Goal and context

<!-- guide -->
Delete a bullet that has no content.
<!-- /guide -->

- **Problem:** What problem do we solve?
- **Why now:** What makes this important now?
- **Vision:** What does success look like, in one sentence?

## 2. Target group

- **Main users:**
- **Personas / segments:**
- **Key needs:**

## 3. Success criteria (metrics)

| Metric | Current state | Target |
| :-: | :-: | :-: |
| | | |

## 4. Scope

### In scope

### Out of scope (non-goals)

## 5. User stories

<!-- guide -->
The most important journeys of the users. Write a story only for a journey that the product must not lose.
<!-- /guide -->

### S-01 — [short name]

As [role], I [action], so that [benefit].

## 6. Drivers

<!-- guide -->
A driver is a fact about the situation or the persons that shapes the product. It stays true if the design changes. It names no part of the system and nothing that the system does.

Examples: "The system is reachable from the internet.", "Several persons use one system.", a business goal, a cost limit, a date.

A statement of what the system does or must not do is a requirement, not a driver, e.g. "No log line holds a secret." Do not write a driver that is true for each product. Do not classify a driver, e.g. as a behaviour or as a quality.
<!-- /guide -->

- **D-01** — [driver]

## 7. Constraints

<!-- guide -->
A constraint is a limit from outside that the product must obey, e.g. a platform, a law, an existing system. A behaviour that the design chose is not a constraint.
<!-- /guide -->

- **C-01** — [constraint]

## 8. Open issues

<!-- guide -->
An entry links its GitHub issue. In a project without GitHub issues, it holds the text.
<!-- /guide -->

- **PRD-OI-01** — [#issue or text]
