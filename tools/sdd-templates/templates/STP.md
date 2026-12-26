# Software Test Plan (STP) — [system name]

**SDD template version:** 2

<!-- guide -->
The complete list of the tests of the project, grouped by category. Each test has a description and the item that it verifies. The description tells what the test does, what it checks, and the expected behaviour. Do not repeat the name of the test. The description has no length limit. The item that a test verifies is:

- Functional test, integration test, QAS test and manual test: a requirement of SRS, a scenario of QAS, or an API of DESIGN.
- Unit test and component test: an operation of section 6.1 or an interface of section 6.2 of DESIGN, a requirement or a scenario. Write `internal` for a test of code that has none of these.
- Each test: a section of DESIGN, for a test of an item that DESIGN specifies outside an interface, e.g. the configuration file or the package. Write it as `DESIGN 8.3`.
- A test of a property of the code, e.g. a type check or a lint: write `none`.

List a test one time, in the section of its category. A row can name more than one item, e.g. a requirement and a scenario. Name each requirement of SRS and each scenario of QAS in a minimum of one row.

Identify an automatic test by its path and its name, e.g. `components/api/tests/test_orders.py::test_order_is_saved`. Identify a manual test by an ID `M-[NN]`. For a test that is planned but not written, write a row with the ID of its entry in "Open issues" in the column "Test". A project with no SRS has no functional test.
<!-- /guide -->

## Terms

<!-- guide -->
A term is a name that the project gives to a thing, a role, a state or a concept. It is a term only if a reader does not know it from general language. An item that a section of this document defines is not a term, e.g. a test double or a mark.

Define each term one time only: in the first document of the project that uses it. For the terms, the order of the documents is PRD, SRS, QAS, DESIGN, TRACE, STP. Do not define here what an earlier document defines.
<!-- /guide -->

- **[term]:** [definition]

## Test environment

<!-- guide -->
How the tests run: the test doubles and the fakes, each mark and what it needs, the test data with its source and its licence, the isolation of the tests.
<!-- /guide -->

[description]

## 1. Unit tests

<!-- guide -->
Tests of one function or one class, with test doubles for each other part.
<!-- /guide -->

| Test | Description | Verifies |
| --- | --- | --- |
| [test] | [description] | [operation, interface, REQ-NNN, QAS-NNN or `internal`] |

## 2. Component tests

<!-- guide -->
Tests of one component or one container through its API, with test doubles for its dependencies.
<!-- /guide -->

| Test | Description | Verifies |
| --- | --- | --- |
| [test] | [description] | [operation, interface, REQ-NNN, QAS-NNN or `internal`] |

## 3. Functional tests

<!-- guide -->
Tests of a requirement through the interfaces of the system, with test doubles for the external systems.
<!-- /guide -->

| Test | Description | Verifies |
| --- | --- | --- |
| [test] | [description] | [REQ-NNN or operation] |

## 4. Integration tests

<!-- guide -->
Tests of the system with the real code or the real service of a direct dependency.
<!-- /guide -->

| Test | Description | Verifies |
| --- | --- | --- |
| [test] | [description] | [REQ-NNN, QAS-NNN, operation or `DESIGN n`] |

## 5. QAS tests

<!-- guide -->
Tests of the response measure of a quality attribute scenario.
<!-- /guide -->

| Test | Description | Verifies |
| --- | --- | --- |
| [test] | [description] | [QAS-NNN] |

## 6. Manual tests

<!-- guide -->
Tests that a person does. Write the full procedure: the preconditions, then numbered steps. Give the expected result of each step.
<!-- /guide -->

| Test | Description | Verifies |
| --- | --- | --- |
| [M-01] | Preconditions: [state of the system]. 1. [action] Expected: [result]. 2. [action] Expected: [result]. | [REQ-NNN, QAS-NNN or operation] |

## 7. Other tests

<!-- guide -->
Remaining test types, such as static analysis tests, memory tests, anything that does not fit previous sections.
<!-- /guide -->

| Test | Description | Verifies |
| --- | --- | --- |
| [test] | [description] | [`DESIGN n` or `none`] |

## 8. Open issues

<!-- guide -->
An entry links its GitHub issue. In a project without GitHub issues, it holds the text.
<!-- /guide -->

- **STP-OI-01** — [#issue or text]
