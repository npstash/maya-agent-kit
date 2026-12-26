# Requirement Trace (TRACE) — [system name]

**SDD template version:** 2

<!-- guide -->
The place of each requirement in the design and in the code. The only purpose of this document is the trace from SRS to DESIGN and to the code. Do not describe behaviour or design here.

- List each requirement and each UI entry of SRS.
- Give the path to the implementation: container, component, then module. The container and the component have their names from DESIGN.
- Stop at the highest level that holds the full implementation. Write "—" in each lower level.
- Write a module as a path in the repository: a file, or a folder if the implementation is the full folder.
- If the implementation is in more than one place, write one row for each place.
- For a requirement that is designed and not implemented, write the ID of its entry in "Open issues" as the module.
<!-- /guide -->

## Terms

<!-- guide -->
A term is a name that the project gives to a thing, a role, a state or a concept. It is a term only if a reader does not know it from general language. An item that a section of this document defines is not a term, e.g. an open issue.

Define each term one time only: in the first document of the project that uses it. For the terms, the order of the documents is PRD, SRS, QAS, DESIGN, TRACE, STP. Do not define here what an earlier document defines.
<!-- /guide -->

- **[term]:** [definition]

## 1. Requirements

| Requirement | Container | Component | Module |
| --- | --- | --- | --- |
| REQ-001 | API | Order service | — |
| REQ-002 | API | Order service | `[path]` |
| REQ-003 | API | — | — |
| UI-01 | Web app | — | — |

## 2. Open issues

<!-- guide -->
An entry links its GitHub issue. In a project without GitHub issues, it holds the text.
<!-- /guide -->

- **TRACE-OI-01** — [#issue or text]
