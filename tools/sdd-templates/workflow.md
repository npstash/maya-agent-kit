# Workflow — an iterative, agile software development process

For a small team, or a team of one person. It connects the documents (PRD, SRS, quality attributes, ADR/ADL, design) with AI agent and GitHub.

## Philosophy

- Documentation is light and living, not heavy and up-front.
- Record in ADL each decision that changes the design in a non-trivial way.
- Record major architectural decisions and their reasons in ADR.
- DESIGN, PRD, SRS, QAS hold the current state. Do not log changes to PRD, SRS and QAS.
- GitHub Actions runs the tests and the QAS checks automatically.
- AI agent keeps the SDD consistent.

## Documents and their roles

These documents form a set of SDD (SW Development Documents). Put them into `[project]/sdd/`. Write the file names in uppercase. For content that is not known yet, write an entry in the section "Open issues" of the document, and refer to the entry by its ID.

| Document | Role | When it is updated | Alias |
| :-: | :-: | :-: | :-: |
| PRD.md | What and why (product): goal, scope, user stories, drivers, constraints | When the user gives or updates a goal, a story, a driver or a constraint | PRD |
| SRS.md | Required behaviour of the system (EARS or structured), the user interface, and the map from the stories to the requirements | When the user gives or updates a requirement, or a story changes | SRS |
| QAS.md | Explicit non-functional requirements as measurable scenarios (ADD), and the map from the stories, drivers and constraints to the scenarios | When the user accepts a scenario, or a story, a driver or a constraint changes | QAS |
| DESIGN.md | Current state of the architecture (C4 levels 1–3): constraints, architecture choices, interfaces, key flows | When a change contradicts it, or one of its sections covers the change | DESIGN |
| TRACE.md | The place of each requirement in the design and in the code | When a requirement, a container, a component or the place of an implementation changes | TRACE |
| STP.md | The complete test plan: each test with its category, its description and the item that it verifies | When a test is added, changed or removed | STP |
| STR.md | The report of the last test run: the tested commit, the results and the line coverage | Before a commit, when the tests ran and the conditions of the test report apply | STR |
| `design/[container].md` | Components of one large container | When section 5 of DESIGN gets too large, must be confirmed | DESIGN |
| `adr/ADR-[yyyymmdd]-[topic].md` | One decision and its reasons | At each important design decision, must be confirmed | ADR |
| ADL.md | Log of the design decisions, one line each | At each non-trivial design decision | ADL |

### Order of the documents

The order is: PRD, then SRS and QAS, then DESIGN, then STP, then TRACE. STR reports one test run. An ADR and the ADL can refer to each document.

- A document refers only to a document that is before it in the order. A document does not know the documents after it.
- The later document holds the map to the earlier document. Thus the trace from PRD to the code is: PRD ← SRS and QAS ← DESIGN ← TRACE, and SRS, QAS and DESIGN ← STP ← STR.
- A map is not complete in the two directions. Each layer adds details that the layer before it does not have.

| Entry | ID | Document |
| --- | --- | --- |
| User story | `S-nn` | PRD |
| Driver | `D-nn` | PRD |
| Constraint | `C-nn` | PRD |
| Requirement, view | `REQ-nnn`, `UI-nn` | SRS |
| Scenario | `QAS-nnn` | QAS |
| Design constraint | `DC-nn` | DESIGN |
| Architecture choice | `AC-nn` | DESIGN |
| Key flow | `KF-nn` | DESIGN |
| Manual test | `M-nn` | STP |
| Open issue | `[document]-OI-nn`, e.g. `DESIGN-OI-01` | each document with the section "Open issues" |

### Template version

Each document has a line with the version of its template. These templates are version 2. A document without the line is version 1.

When you create `sdd/`, ask the user for the requirement format of SRS: EARS or structured. Write it in the "Requirement format" line of SRS. Use only that format in the project. To change the format, convert all requirements and change the line.

## Variants

The process has two variants.

- Full variant: the default. It uses each document of the table above.
- Service variant: for a reusable service that more than one project uses, e.g. an STT service or an agent broker.

Use the service variant only when the user asks for it. The service variant uses these documents:

| Document | Service variant |
| :-: | :-: |
| PRD.md | Required, in the short form: goal, scope, drivers, constraints. No user stories |
| SRS.md | Do not create |
| QAS.md | Optional |
| DESIGN.md | Required |
| TRACE.md | Do not create |
| STP.md | Required |
| STR.md | Required |
| ADL.md | Required |
| `adr/ADR-[yyyymmdd]-[topic].md` | Optional |

The API defines a service. Write the required behaviour of the service in the "Interfaces" section of DESIGN.md. Do not change the structure of DESIGN.md.

Create an optional document only when the user asks. A project with no SRS.md in `sdd/` uses the service variant. In the service variant, skip each instruction of this workflow that uses a document that the project does not have.

## Iteration loop (one increment)

### 1. Framing

- Update PRD: goal, scope, success criteria, drivers, constraints.
- Add a user story to PRD only with the explicit consent of the user.
- When the user describes a required behaviour, add or update an SRS requirement.
- If there are new quality drivers, propose a QAS scenario. Add it only with the explicit consent of the user.

### 2. Increment planning

- Split the work into GitHub Issues with acceptance criteria.
- An issue can refer to a user story or to an SRS requirement. PRD and SRS do not refer to the issue.

### 3. Design (when a decision is important)

- Ask AI agent to propose a solution against the SRS, the drivers and the QAS.
- For an important choice, offer to create an ADR (options, decision, consequences, drivers).
- Add a line to ADL only for an accepted decision, after DESIGN shows it. A proposed decision has only an ADR with the status Proposed.
- Update DESIGN if the decision changes the picture. Write an architecture choice for each QAS scenario.
- In DESIGN, update the C4 level that the change affects: context, containers or components.

### 4. Implementation with AI agent

- Work on one branch per user story.
- AI agent implements according to DESIGN and the acceptance criteria.
- AI agent updates an SDD document when a change contradicts it, or when a section of its template covers the change. For each propose decision choice, list which SDD documents would be changed.

### 5. Verification (automatic)

- GitHub Actions runs the tests. 
- The SRS requirements and the QAS scenarios are test cases.
- Run the tests in phases, in this order:
  1. Static analysis: type check, lint.
  2. Unit tests.
  3. Functional tests: the SRS requirements.
  4. QAS tests: the QAS scenarios.
- Run all phases, also after a failure. Report each failure.
- Give the folder of each phase in the deployment section of DESIGN.
- Write the procedure of each manual test only in STP.

### 6. Review and merge

- A pull request combines the code and the document updates.
- The review confirms conformance with SRS, DESIGN and the QAS.
- DESIGN shows the new state.
- PR comment summarizes changes in any SDD document as list.
