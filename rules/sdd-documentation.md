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
- If the code that you change has a behaviour that the user of the system needs, and no requirement covers it, propose the requirement. Write its full text in the reply and ask the user. Do not add it before the confirmation. In a service SDD, do not propose a requirement.
- If the request contradicts a requirement, stop before you change the code. Quote the requirement and ask the user.
- If the code and the SDD already disagree, and no open issue of the SDD records it, tell the user. Do not select the correct one yourself.
- End the reply about a change with the list "SDD changes:". Write one line for each item that you changed or checked:
  `- <document> <item> — <added | changed | removed | unchanged> (<contradiction | coverage>): <the difference>`.
  If no item changed, write only `SDD: no change, <reason>`.

## Sync

Make each update in the same task and in the same commit as the change. Do not postpone it.

| Change of | Update |
| --- | --- |
| Code | The SDD statements about it ("Code and SDD agree") |
| Story, driver, constraint | The PRD maps of SRS, QAS and DESIGN 1.2. A driver has an effect in a minimum of one map |
| Requirement, UI entry | SRS (PRD map), TRACE 1, STP (its row) |
| Scenario | QAS (PRD map), DESIGN 2 (Architecture choices), STP (its row) |
| Design constraint | DESIGN 1.2 |
| Item of DESIGN 6 or 8 | STP (its row). In a service SDD, also TRACE 1 |
| Item of DESIGN 9 | STP, if a test verifies it (its row) |
| Relation in DESIGN 3 or 4 | DESIGN 7 or 2 (a message for the relation) |
| Container, component | TRACE 1, DESIGN 1.2 |
| Place of an implementation | TRACE 1 |
| Test | STP (the row of its item) |
| Default value | Each occurrence of its name |
| Use of a term in a document before the document that defines it | Move the definition to the first document that uses the term |
| Diagram | Run `run.sh check-diagrams <file>` of [sdd-templates](../tools/sdd-templates/README.md) |
| Open issue, when solved | Its entry and each reference to its ID |

## Templates

The templates of the SDD documents are in [templates](../tools/sdd-templates/templates/).

- Before you write into a document, read its template.
- A service SDD has no stories and no SRS. There, write the version `2/Service` in each document whose template has a text for it.
- Each document can only contain required sections of its template. Do not add, rename or move a section of the template.
- Do not copy a block between `<!-- guide -->` and `<!-- /guide -->` into a document. Replace each placeholder in brackets.
- You can add a subsection to a section of the template. It must add details or group the content of its parent, and stay in the scope of its parent.
- If content fits no section of the template, ask the user. Change the structure only with the explicit approval of the user.
- Write "None." in a section of the template that has no content.
- Write content that is not known as an entry in the section "Open issues" of the document. Refer to the entry by its ID.
- Do not change the ID of an entry. Do not use an ID again. To remove an entry, delete it: leave no stub.

## Other documents

- Describe each subject that an SDD template covers only in the SDD. Do not describe it in another document,
  e.g. a file in `docs/` or a comment block.
- Do not copy SDD content into another document. Another document can refer to the SDD.
- Do not refer from the SDD to a document outside `sdd/`. To name an entry of another project, write `<project>:<ID>`, e.g. `gustav_voice_code:REQ-169`.
- Name the design of another project only for a direct dependency: the project and its interface, operation or value in words, e.g. "the agent API of gustav_agent_broker". Write no section number and no link.

## Target environment

- Write "target host", "target environment" or "target runtime" for the deployment target. Do not write a host name.
- Describe the target environment in the section "Deployment" of `DESIGN.md`: the current hardware, OS, container
  runtime and devices.
- For a measurement or a verification, give the hardware, not a host name.

## Requirements and dependencies

- The project with the SRS is the root of the product requirements. Cover each requirement in its DESIGN.md or in an API of a direct dependency.
- Check that the APIs of the dependencies of a project give each behaviour that its own APIs need. Check the dependencies of each dependency in the same way.

## Test plan

- Do not add a requirement only to give a test an item.
- Do not write a test result, the state of a test (e.g. done, not done, passed, failed) or the date of a run.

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
