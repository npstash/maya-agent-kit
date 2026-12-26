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

These documents form a set of SDD (SW Development Documents). Put them into `[project]/sdd/`. Write the file names in uppercase.

| Document | Role | Alias |
| :-: | :-: | :-: |
| PRD.md | What and why (product): goal, scope, user stories, drivers, constraints | PRD |
| SRS.md | Required behaviour of the system (EARS or structured), the user interface, and the map from the stories and the drivers to the requirements | SRS |
| QAS.md | Explicit non-functional requirements as measurable scenarios (ADD), and the map from the drivers and the constraints to the scenarios | QAS |
| DESIGN.md | Current state of the architecture (C4 levels 1–3): constraints, the map from the drivers and the constraints to the design, architecture choices, interfaces, key flows | DESIGN |
| TRACE.md | The place of each requirement in the design and in the code. In a service SDD: of each item of the interfaces and the data | TRACE |
| STP.md | The test environment and the test plan: the tests of each requirement, scenario and design item, by test procedure | STP |
| STR.md | The report of the last test run: the tested commit, the results and the line coverage | STR |
| `design/[container].md` | Components of one large container. Must be confirmed | DESIGN |
| `adr/ADR-[yyyymmdd]-[topic].md` | One decision and its reasons. Must be confirmed | ADR |
| ADL.md | Log of the design decisions, one line each | ADL |

### Order of the documents

The order is: PRD, then SRS and QAS, then DESIGN, then STP, then TRACE. A document refers only to a document before it. The later document holds the map to the earlier one. A map does not cover each entry: each document adds details that the document before it does not have.

When you create `sdd/`, ask the user for the requirement format of SRS: EARS or structured. Write it in the "Requirement format" line of SRS. Use only that format in the project. To change the format, convert all requirements and change the line.

## Variants

An SDD has one of two variants.

- Full SDD: the default. It uses each document of the table above.
- Service SDD: for a reusable service that more than one project uses, e.g. an STT service or an agent broker. It has no stories and no SRS.

Write a service SDD only when the user asks for it. A service SDD uses these documents:

| Document | Service SDD |
| :-: | :-: |
| PRD.md | Required, in the short form: goal, scope, drivers, constraints. No user stories |
| SRS.md | Do not create |
| QAS.md | Only when the service has a scenario |
| DESIGN.md | Required |
| TRACE.md | Required: the items of the interfaces and the data of DESIGN in place of the requirements |
| STP.md | Required |
| STR.md | Required |
| ADL.md | Required |
| `adr/ADR-[yyyymmdd]-[topic].md` | Optional |

The API defines a service. Write the required behaviour of the service in the "Interfaces" section of DESIGN.md. Do not change the structure of DESIGN.md.

Create an optional document only when the user asks. The line of the template version of PRD.md gives the variant: `2/Service` is a service SDD. In a service SDD, skip each instruction of this workflow that uses a document that the project does not have.

## Iteration loop (one increment)

### 1. Framing

- Update PRD: goal, scope, success criteria, drivers, constraints.
- When the user describes a required behaviour, add or update an SRS requirement.
- If there are new quality drivers, propose a QAS scenario.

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
- For each proposed design choice, list the SDD documents that it changes.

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
