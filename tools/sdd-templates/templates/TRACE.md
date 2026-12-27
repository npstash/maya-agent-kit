# Requirement Trace (TRACE) — [system name]

**SDD template version:** 2

<!-- guide -->
The place of each traced item in the design and in the code. The only purpose of this document is this trace. Do not describe behaviour or design here.

- List each requirement and each UI entry of SRS.
- In a service SDD, list each item of sections 6 and 8 of DESIGN in place of the requirements.
- An item of DESIGN is the smallest item that DESIGN names: a numbered subsection, a named topic in it, or a table row. The guide of `STP.md` defines a named topic and a table row. Write `DESIGN 6.1.1`, `DESIGN 6.1.1: [topic]` or `DESIGN 6.2: [first cell]`. Do not list operations.
- Give the path to the implementation: container, component, then module. The container and the component have their names from DESIGN.
- Stop at the highest level that holds the full implementation. Write "—" in each lower level.
- Write a module as a path in the repository: a file, or a folder if the implementation is the full folder.
- If the implementation is in more than one place, write one row for each place.
- For a component that a library provides, write the library of section 9 of DESIGN as the module: `library [name]`.
- For an implementation outside each container, e.g. a host script, write `host` as the container and "—" as the component. Such a row always has a module.
- For an item that is designed and not implemented, write the ID of its open issue as the module, e.g. `TRACE-OI-01`.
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

<!-- guide -->
Example of a service SDD:

| DESIGN item | Container | Component | Module |
| --- | --- | --- | --- |
| DESIGN 6.1.1 | API | Order service | — |
| DESIGN 6.1.1: Heartbeat | API | Router | `[path]` |
| DESIGN 6.2: Order service | API | Order service | `[path]` |
| DESIGN 8.2 | API | — | `[path]` |
<!-- /guide -->

## 2. Open issues

<!-- guide -->
An entry links its GitHub issue. In a project without GitHub issues, it holds the text.
<!-- /guide -->

- **TRACE-OI-01** — [#issue or text]
