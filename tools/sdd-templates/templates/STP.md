# Software Test Plan (STP) — [system name]

**SDD template version:** 2

<!-- guide -->
The tests of each item of the project, by test procedure. An item is one of these:

- a requirement or a UI entry of SRS;
- a scenario of QAS;
- an item of section 6, 8 or 9 of DESIGN. It is the smallest item that DESIGN names: a numbered subsection, a named topic in it, or a table row. A named topic is a heading with no number, or the bold start of a paragraph or a list item. A table row is an item only if the first column of its table names containers, components or ports. The table is in section 6.1 or 6.2, and no named topic is before it. The name of a row is its first cell; a part in parentheses at the end is optional. Rows with the same first cell are one item. Write `DESIGN 6.1.1`, `DESIGN 6.1.1: [topic]` or `DESIGN 6.2: [first cell]`. Do not list operations.

Give each item a row in the section of the procedure that runs its tests. If two procedures run its tests, give it a row in each. Exception: give an item of section 9 of DESIGN a row only if a test verifies it. A row names the tests that verify the item:

- a test function by its path and its name, in a code span, e.g. `components/api/tests/test_orders.py::test_order_is_saved`;
- a test file or a folder, in a code span, when all its tests verify the item;
- a manual test by its ID M-[NN], with no code span.

A test can be in more than one row. An item of section 9 of DESIGN with no test has no row. For each other item with no test, write the ID of its entry in "Open issues" in the column "Tests". An item with no code is such an item. Put this row in the section of the procedure of the planned test. Do not list a test that verifies no item, e.g. an internal test, a lint or a type check. Do not classify the tests by type. Do not describe a test: its name tells what it checks.
<!-- /guide -->

## Terms

<!-- guide -->
A term is a name that the project gives to a thing, a role, a state or a concept. It is a term only if a reader does not know it from general language. An item that a section of this document defines is not a term, e.g. a test double or a mark.

Define each term one time only: in the first document of the project that uses it. For the terms, the order of the documents is PRD, SRS, QAS, DESIGN, TRACE, STP. Do not define here what an earlier document defines.
<!-- /guide -->

- **[term]:** [definition]

## Test environment

<!-- guide -->
What all procedures share: the test doubles with what each stands for, the test data, the isolation of the tests. Give the source and the licence of the test data. Write the commands, the marks and the needs of the tests only in the procedure sections.
<!-- /guide -->

[description]

## 1. [test procedure]

<!-- guide -->
Write one section for each test procedure. A procedure is one way to run tests: one command, or the work of a person. Tests with different commands, marks or needs are in different procedures.
<!-- /guide -->

- **Framework:** [test framework]
- **Command:** [command]
- **Marks:** [the marks that select the tests, and what each mark needs; or none]
- **Needs:** [what the procedure needs, e.g. the target machine; or none]

| Item | Tests |
| --- | --- |
| REQ-001 | `[path]::[name]`, `[path]::[name]` |
| REQ-003 | STP-OI-01 |
| UI-01 | `[test file]` |
| QAS-001 | `[tests folder]` |
| DESIGN 6.1 | `[path]::[name]` |
| DESIGN 6.1: [topic] | `[path]::[name]` |
| DESIGN 6.2: Order service | `[test file]` |
| DESIGN 8 | `[test file]` |

## 2. [manual test procedure]

<!-- guide -->
Tests that a person does. Write this section only if the project has a manual test. Write the full procedure of each test: the preconditions, then numbered steps. Give the expected result of each step.
<!-- /guide -->

- **Framework:** manual
- **Needs:** [what the procedure needs, e.g. the target machine; or none]

### M-01 — [name]

Preconditions: [state of the system].

1. [action] Expected: [result].
2. [action] Expected: [result].

| Item | Tests |
| --- | --- |
| REQ-002 | M-01 |

## Open issues

<!-- guide -->
An entry links its GitHub issue. In a project without GitHub issues, it holds the text.
<!-- /guide -->

- **STP-OI-01** — [#issue or text]
