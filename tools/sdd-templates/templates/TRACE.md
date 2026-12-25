# Requirement Trace (TRACE) — [system name]

**SDD template version:** 2

<!-- guide -->
The place of each requirement in the design and in the code. The only purpose of this document is the trace from SRS to DESIGN and to the code. Do not describe behaviour or design here.

- List each requirement and each UI entry of SRS.
- Give the path to the implementation: container, component, module, then interface or class. The container and the component have their names from DESIGN.
- Stop at the highest level that holds the full implementation. Write "—" in each lower level.
- Write a module as a path in the repository.
- If the implementation is in more than one place, write one row for each place.
<!-- /guide -->

## 1. Requirements

| Requirement | Container | Component | Module | Interface or class |
| --- | --- | --- | --- | --- |
| REQ-001 | [container] | [component] | — | — |
| REQ-002 | [container] | [component] | `[path]` | `[name]` |
| REQ-003 | [container] | — | — | — |
| UI-01 | [container] | [component] | — | — |

## 2. Open issues

<!-- guide -->
An entry links its GitHub issue. In a project without GitHub issues, it holds the text.
<!-- /guide -->

- **TRACE-OI-01** — [#issue or text]
