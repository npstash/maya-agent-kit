# Design — [system name]

**SDD template version:** 2

<!-- guide -->
The full view of the architecture, made during review and BEFORE implementation. This is the source of truth for the intended architecture. For the reasons, see the ADRs. The structure follows the C4 model, levels 1 to 3. Do not describe classes or code.

Draw diagrams as Mermaid `flowchart`, with C4 conventions: a labelled box for each element, `[( )]` for a data store, a `subgraph` for a boundary. Write the purpose and the protocol on each relation.

- Draw each relation between the two elements that have it. Do not draw an arrow that skips an element.
- Draw only a relation that the component sections or the interface sections state.
- If a flow gets too long, split it into two diagrams. Do not hide a step.
- Write the name of an element alone on the first line of its label, with no punctuation at its end. Use the same name in each diagram.
- Draw a dependency, e.g. "implements" or "uses", as a dotted arrow. A dependency is not communication: it needs no message.

If section 5 of one container becomes too large, move it to `design/[container].md`. Keep a link to it in section 5.

Describe the design of each part, also of a part that has no code. Do not state what is implemented: TRACE and STP show it.

Do not state a log line: a level, the name of an event or the text of a line. Exceptions: an audit record, a log that is a feature for the user, and a line that an interface or a manual procedure reads.

This document refers only to PRD, SRS, QAS and the ADRs.
<!-- /guide -->

## Terms

<!-- guide -->
A term is a name that the project gives to a thing, a role, a state or a concept. It is a term only if a reader does not know it from general language. An item that a section of this document defines is not a term, e.g. a container or a default value.

Define each term one time only: in the first document of the project that uses it. For the terms, the order of the documents is PRD, SRS, QAS, DESIGN, TRACE, STP. Do not define here what an earlier document defines.
<!-- /guide -->

- **[term]:** [definition]

## 1. Constraints

### 1.1 Design constraints

<!-- guide -->
A constraint that the design or the target environment causes, and that PRD does not have. Write a constraint of the business in PRD, not here. The entry is the only statement of the constraint: a section that depends on it refers to its ID.
<!-- /guide -->

- **DC-01** — [constraint]
- **DC-02** — [constraint]

### 1.2 PRD map

<!-- guide -->
List each driver and each constraint of PRD, and each design constraint. Give the items of this document that the entry shapes, by ID or by section number. An entry with no effect on the design gets "none".
<!-- /guide -->

| Entry | DESIGN items |
| --- | --- |
| D-01 | AC-01 |
| C-01 | 6.1 |
| DC-01 | 9 |
| DC-02 | none |

## 2. Architecture choices

<!-- guide -->
The current design for each scenario of QAS. Write a minimum of one choice for each scenario. Do not write a choice without a scenario. Use the diagram type that shows the quality, e.g. a structure diagram for modifiability, a sequence diagram for a time limit. Describe the design as it is now; the reasons are in the ADRs.
<!-- /guide -->

### AC-01 — [name]

- **Scenarios:** QAS-001
- **Requirements:** REQ-[nnn], or none
- **ADRs:** ADR-[yyyymmdd]-[topic], or none

[the choice, with a diagram]

## 3. System context (C4 level 1)

<!-- guide -->
The system as a black box. Show the users, the external systems and the relations to them. Give the Mermaid class `external` to each element outside the system that has a relation to an other element outside the system.
<!-- /guide -->

System boundary: [the elements inside the system, and the elements that are near it but outside, e.g. a local data store of another tool]

```mermaid
flowchart TD
    U[User<br/><i>person</i>] -->|uses, HTTPS| S[System name<br/><i>this system</i>]
    S -->|sends email, SMTP| E[Email service<br/><i>external system</i>]
    S -->|reads orders, REST| X[ERP<br/><i>external system</i>]
```

- **User:** role
- **Email service:** role
- **ERP:** role

## 4. Containers (C4 level 2)

<!-- guide -->
The units that run or store data separately: applications, services, databases, queues. Give the technology of each one. In the description of a container, give the language and the layout of its code in one sentence.
<!-- /guide -->

```mermaid
flowchart TD
    U[User] -->|HTTPS| W
    subgraph S[System name]
        W[Web app<br/><i>React</i>] -->|JSON, HTTPS| A[API<br/><i>Python, FastAPI</i>]
        A -->|SQL| D[(Database<br/><i>PostgreSQL</i>)]
    end
    A -->|SMTP| E[Email service]
    A -->|REST| X[ERP]
```

- **Web app:** responsibility
- **API:** responsibility
- **Database:** responsibility

## 5. Components (C4 level 3)

<!-- guide -->
Write a subsection only for a container with a complex inside. Describe a component that more than one container uses in one subsection only. Refer to it from the other subsections.

Do not draw a utility component that many components use, e.g. a logger. Keep it in the list of the components. If a diagram must show a utility, give its node the Mermaid class `utility`.
<!-- /guide -->

### 5.1 [container name]

```mermaid
flowchart TD
    subgraph A[API]
        R[Router] --> O[Order service]
        O --> P[Repository]
    end
    P -->|SQL| D[(Database)]
```

- **Router:** responsibility
- **Order service:** responsibility
- **Repository:** responsibility

## 6. Interfaces

<!-- guide -->
- Describe each behaviour at the API that shows it: section 6.1 for a container, section 6.2 for an internal API of a component.
- Describe a behaviour outside the API in one case only: an API of another design declares the operation, this implementation adds behaviour that it does not specify, and no internal API covers that behaviour.
- If a behaviour fits no API, consult user.
- When more than one implementation serves an API, define each behaviour that a client sees in the design of the API, also the failures. The design of each implementation refers to it and adds only what the API leaves open.
<!-- /guide -->

### 6.1 Container interfaces

<!-- guide -->
The public interfaces of each container, in detail. List each operation with a brief description. Give the schema of each message in section 8.
<!-- /guide -->

| Container | Operation | Description |
| --- | --- | --- |
| API | `GET /orders/{id}` | [brief description] |

### 6.2 Component interfaces

<!-- guide -->
A list of the interface of each component, with a short description. Do not list functions or members.
<!-- /guide -->

| Component | Interface | Used by |
| --- | --- | --- |
| Order service | [short description] | Router |

## 7. Key flows

<!-- guide -->
Sequence diagrams and state diagrams of the communication between the elements of sections 3 to 5. A flow can be inside one container. Give each participant the name of its element in the C4 diagrams.

Select the flows in this order:

1. One flow for each story of PRD.
2. Each behaviour that is complex or affects many API items. The API items in section 6 refer to the flow by its ID.
3. More flows, until each relation of the diagrams of sections 3 and 4 has a message in a diagram of this section or of section 2. This includes the relations to a data store. A relation to a node of the class `utility` needs no message. A relation between two nodes of the class `external` needs no message.

A relation of section 5 needs a flow only by items 1 and 2. Do not write other flows.
<!-- /guide -->

### KF-01 — [name]

- **Story, requirements or operations:** S-[nn], or REQ-[nnn], or an operation of section 6.1, or none

```mermaid
sequenceDiagram
    User->>Web app: action
    Web app->>API: request
    API->>ERP: request
    API->>Database: query
    API->>Email service: message
    API-->>Web app: response
```

## 8. Data model

<!-- guide -->
Design the data before implementation: state, files, configuration, messages and their schemas. Use an ER diagram only for a database.
<!-- /guide -->

```mermaid
erDiagram
    ENTITY_A ||--o{ ENTITY_B : has
```

## 9. Deployment

<!-- guide -->
Where each container runs, and the dependencies that each container needs.
<!-- /guide -->

| Dependency | Container | Use |
| --- | --- | --- |
| [package or tool] | [container] | [use] |

## 10. Open issues

<!-- guide -->
An entry is a part that has no design, or a design that needs an update. A missing implementation is not an entry of this section.

An entry links its GitHub issue. In a project without GitHub issues, it holds the text.

A permanent limit of the design is not an open issue. Where a limit exists, write it under a subsection "Known limits" of the section that it limits.
<!-- /guide -->

- **DESIGN-OI-01** — [#issue or text]

## 11. Default values

| Name | Default | Unit | Configuration key | Meaning |
| --- | --- | --- | --- | --- |
| [NAME] | [value] | [unit] | [key] | [meaning] |
