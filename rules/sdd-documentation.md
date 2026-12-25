# SDD documentation

The SDD (SW Development Documents), their process and the variants of the process are in
[workflow.md](../tools/sdd-templates/workflow.md).

- Apply the workflow only to a project with an `sdd/` folder.
- In a project with `sdd/`, the decision log of the project is `sdd/ADL.md`.

## Code and SDD agree

This section applies to each change of the project, also a bug fix or a refactoring. It applies also if the user does not mention the SDD.

Before you change code, read the parts of the SDD that describe it. After the change, compare the result with the SDD. Change an SDD document only in these cases:

1. **Contradiction**: the change makes a statement in the document incorrect. Correct the statement. If it is an implementation detail, delete it.
2. **Coverage**: the change adds or removes something that a section of the template covers, at the level of detail of that section. Add or remove it there.

In all other cases, do not change the SDD.

- Do not write implementation details: classes, private functions, algorithms, libraries with no effect on the architecture, or the reason for a bug fix. This does not apply to `TRACE.md`.
- Test for a detail: imagine a rewrite of the code that keeps the interfaces, their behaviour, the stored data, the containers and the components. If the statement can become incorrect, it is an implementation detail. Do not write it.
- Change the existing statement. Do not add a second statement about the same subject.
- Add a requirement to `SRS.md` only for a behaviour that the user asks for or confirms.
- If the code that you change has a behaviour that the user of the system needs, and no requirement covers it, propose the requirement. Write its full text in the reply and ask the user. Do not add it before the confirmation. In a project without `SRS.md`, do not propose a requirement.
- If the request contradicts a requirement, stop before you change the code. Quote the requirement and ask the user.
- If the code and the SDD already disagree, tell the user. Do not select the correct one yourself.
- End the reply about a change with the list "SDD changes:". Write one line for each item that you changed or checked:
  `- <document> <item> — <added | changed | removed | unchanged> (<contradiction | coverage>): <the difference>`.
  If no item changed, write only `SDD: no change, <reason>`.

## Sync

Make each update in the same task and in the same commit as the change. Do not postpone it.

| Change of | Update |
| --- | --- |
| Code | The SDD statements about it ("Code and SDD agree") |
| Story, driver, constraint | SRS (Story map), QAS (PRD map), DESIGN 1.2 (Constraint map) |
| Requirement, UI entry | SRS (Story map), TRACE 1, STP (the rows that verify it) |
| Scenario | QAS (PRD map), DESIGN 2 (Architecture choices), STP 5 |
| Design constraint | DESIGN 1.2 |
| Relation in DESIGN 3 or 4 | DESIGN 7 or 2 (a message for the relation) |
| Container, component | TRACE 1, DESIGN 1.2 |
| Place of an implementation | TRACE 1 |
| Test | STP (its row) |
| Default value | Each occurrence of its name |
| Diagram | Run `run.sh check-diagrams <file>` of [sdd-templates](../tools/sdd-templates/README.md) |
| Open issue, when solved | Its entry and each reference to its ID |

## Templates

The templates of the SDD documents are in [templates](../tools/sdd-templates/templates/).

- Before you write into a document, read its template.
- Each document can only contain required sections of its template. Do not add, rename or move a section of the template.
- Do not copy the guidance of a template into a document, e.g. "How to write a requirement", the examples and the placeholders.
- You can add a subsection to a section of the template. It must add details or group the content of its parent, and stay in the scope of its parent.
- If content fits no section of the template, ask the user. Change the structure only with the explicit approval of the user.
- Write content that is not known as an entry in the section "Open issues" of the document. Refer to the entry by its ID.
- Do not change the ID of an entry. Do not use an ID again.

## Other documents

- Describe each subject that an SDD template covers only in the SDD. Do not describe it in another document,
  e.g. a file in `docs/` or a comment block.
- Do not copy SDD content into another document. Another document can refer to the SDD.
- Do not refer from the SDD to a document outside `sdd/`.

## Target environment

- Write "target host", "target environment" or "target runtime" for the deployment target. Do not write a host name.
- Describe the target environment in the section "Deployment" of `DESIGN.md`: the current hardware, OS, container
  runtime and devices.
- For a measurement or a verification, give the hardware, not a host name.

## Behaviour in DESIGN.md

- Describe each behaviour at the API that shows it: section 6.1 for a container, section 6.2 for an internal API of a component.
- Describe a behaviour outside the API in one case only: an API of another design declares the operation, this implementation adds behaviour that it does not specify, and no internal API covers that behaviour.
- If a behaviour fits no API, consult user.
- When more than one implementation serves an API, define each behaviour that a client sees in the design of the API, also the failures. The design of each implementation refers to it and adds only what the API leaves open.

## Diagrams

- Draw each relation between the two elements that have it. Do not draw an arrow that skips an element.
- Draw only a relation that the component sections or the interface sections state.
- If a flow gets too long, split it into two diagrams. Do not hide a step.

## Requirements and dependencies

- The project with the SRS is the root of the product requirements. Cover each requirement in its DESIGN.md or in an API of a direct dependency.
- Check that the APIs of the dependencies of a project give each behaviour that its own APIs need. Check the dependencies of each dependency in the same way.

## Quality attribute scenarios

- When you propose a scenario, propose the story, the driver or the constraint of PRD that it relates to.
- Propose a scenario only if it needs an architecture choice, and a different choice breaks its measure.
- Do not write a scenario that each design meets with no effort, e.g. the time of a simple action in normal conditions.
- Do not write a scenario that only coding discipline, a library or a deployment setting meets.
- Write a required behaviour as a requirement, not as a scenario.

## Test plan

- Do not add a requirement only to give a test an item.
- Describe only the tests and their procedures. Do not write a test result, the state of a test (e.g. done, not done, passed, failed) or the date of a run.

## Test report

- Update `sdd/STR.md` only when all of these conditions apply:
  1. You are about to commit changes.
  2. The tests ran on these changes.
  3. The commit increases a version. This condition applies only to a project with versioned deliverables.
- Do not run the tests only to update `sdd/STR.md`.
- Do not let CI write `sdd/STR.md`.

## Values

- Write each value (a limit, a time, a default) as an uppercase name, e.g. `RETRY_COUNT`.
- Define each name with its default in the "Default values" section of one SDD document: the
  first document that uses the value.
- In other documents, use the same name. Do not define it again. Refer to the document that
  defines it.
- In the text, write the default and the unit in parentheses after the name, e.g.
  `RETRY_COUNT (3)`, `SOME_TIMEOUT (1000 ms)`. Do not do this in the "Default values" table
  and in code blocks.

## Components

This section applies only to a project that keeps its components in separate folders. If
the repository has a rule that defines components, use its definition.

- Do not apply the workflow to a component. Update the SDD of the parent project.
- Create an `sdd/` folder in a component only with the explicit confirmation of the user.
