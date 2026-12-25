# Requirement Trace (TRACE) — [system name]

**SDD template version:** 2

The place of each requirement in the design and in the code. The only purpose of this document is the trace from SRS to DESIGN and to the code. Do not describe behaviour or design here.

- List each requirement and each UI entry of SRS.
- Give the path to the implementation: container, component, module, then interface or class. The container and the component have their names from DESIGN.
- Stop at the highest level that holds the full implementation. Write "—" in each lower level.
- Write a module as a path in the repository.
- If the implementation is in more than one place, write one row for each place.

## 1. Requirements

| Requirement | Container | Component | Module | Interface or class |
| --- | --- | --- | --- | --- |
| REQ-001 | [container] | [component] | — | — |
| REQ-002 | [container] | [component] | `[path]` | `[name]` |

## 2. Open issues

Give each entry an ID. An entry links to its GitHub issue. If the project has no GitHub issues, write the text of the entry here. In the text of the document, refer to the entry by its ID.

- **TRACE-OI-01** — [#issue or text]
