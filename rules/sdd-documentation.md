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

- Do not write implementation details: classes, private functions, algorithms, libraries with no effect on the architecture, or the reason for a bug fix.
- Test for a detail: imagine a rewrite of the code that keeps the interfaces, their behaviour, the stored data, the containers and the components. If the statement can become incorrect, it is an implementation detail. Do not write it.
- Change the existing statement. Do not add a second statement about the same subject.
- Add a requirement to `SRS.md` only for a behaviour that the user asks for or confirms.
- If the code that you change has a behaviour that the user of the system needs, and no requirement covers it, propose the requirement. Write its full text in the reply and ask the user. Do not add it before the confirmation. In a project without `SRS.md`, do not propose a requirement.
- Update the SDD in the same task, and commit it together with the code. Do not postpone the update.
- If the request contradicts a requirement, stop before you change the code. Quote the requirement and ask the user.
- If the code and the SDD already disagree, tell the user. Do not select the correct one yourself.
- End the reply about a change with the list "SDD changes:". Write one line for each item of an SDD document that you changed, and for each item that you checked for the change and kept:
  `- <document> <item> — <added | changed | removed | unchanged> (<contradiction | coverage>): <the difference in one sentence>`.
  The item is an ID or a section number. Omit the part in parentheses for `unchanged`. If no item changed, write only `SDD: no change, <reason>`.

## Direction of the references

The order of the documents and the IDs of their entries are in the workflow.

- Refer from a document only to a document that is before it in the order. Do not name a later document, or an entry of it, in an earlier document.
- Write the relation to an earlier document as a map in the later document. Write only IDs in a map. Do not copy the text of an entry.
- Do not change an ID. Do not use an ID again.
- Add a user story to `PRD.md` only with the explicit consent of the user.

## Changes that need more than one document

Make each of these updates in the same commit as the change.

| Change | Update |
| --- | --- |
| A story, a driver or a constraint is added or removed | The story map of `SRS.md`, the PRD map of `QAS.md`, the constraint map of `DESIGN.md` |
| A requirement or a UI entry is added or removed | The story map of `SRS.md`, `TRACE.md`, the rows of `STP.md` |
| A scenario is added or removed | The PRD map of `QAS.md`, the architecture choices of `DESIGN.md`, the rows of `STP.md` |
| A design constraint is added or removed | The constraint map of `DESIGN.md` |
| A relation of a C4 diagram of level 1 or 2 is added or removed | A key flow or an architecture choice with a message for the relation |
| A container or a component is added, renamed or removed | `TRACE.md`, the constraint map of `DESIGN.md` |
| The place of the implementation of a requirement changes | `TRACE.md` |
| An open issue is added or solved | The entry in "Open issues" and each reference to its ID |

## Templates

The templates of the SDD documents are in [templates](../tools/sdd-templates/templates/).

- Each document can only contain required sections of its template. Do not add, rename or move a section of the template.
- Do not copy the guidance of a template into a document, e.g. "How to write a requirement", the examples and the placeholders.
- You can add a subsection to a section of the template. It must add details or group the content of its parent, and stay in the scope of its parent.
- If content fits no section of the template, ask the user. Change the structure only with the explicit approval of the user.
- This rule and the templates are version 2. A document without the line of the template version is version 1.
- If a project has a document of version 1, tell the user. Migrate only when the user asks. Migrate all documents of the project in one step.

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
- Use a flow in section 7 for a behaviour that is complex, important or affects many API items. Describe it there in detail. The API items refer to the flow.

## Diagrams

- Draw each relation between the two elements that have it. Do not draw an arrow that skips an element.
- Draw only a relation that the component sections or the interface sections state.
- If a flow gets too long, split it into two diagrams. Do not hide a step.
- Give each participant of a sequence diagram the name of its element in the C4 diagrams.
- Do not draw a utility component that many components use. Keep it in the list of the components.
- After you change a diagram, run `run.sh check-diagrams <file>` of [sdd-templates](../tools/sdd-templates/README.md).

## Requirements and dependencies

- The project with the SRS is the root of the product requirements. Cover each requirement in its DESIGN.md or in an API of a direct dependency.
- Check that the APIs of the dependencies of a project give each behaviour that its own APIs need. Check the dependencies of each dependency in the same way.

## Quality attribute scenarios

- Add a scenario only with the explicit consent of the user.
- When you propose a scenario, propose the story, the driver or the constraint of PRD that it relates to.
- Propose a scenario only if it needs an architecture choice, and a different choice breaks its measure.
- Write a minimum of one architecture choice in `DESIGN.md` for each scenario. Remove a choice that has no scenario.
- Do not write a scenario that each design meets with no effort, e.g. the time of a simple action in normal conditions.
- Do not write a scenario that only coding discipline, a library or a deployment setting meets.
- Write a required behaviour as a requirement, not as a scenario.

## Test plan

- Keep `sdd/STP.md` in each project with an `sdd/` folder, in the full variant and in the service variant.
- List each test of the project in it, in the category of the test, with its description and the item that it verifies.
- Name each requirement and each scenario in a minimum of one row: a test, or a planned test with the ID of its open issue.
- Do not add a requirement only to give a test an item. Use an API of DESIGN, or `internal`, as the template says.
- Write in each description what the test does, what it checks and the expected behaviour. Read the code of the test for it. Do not repeat the name of the test.
- Write the full procedure of each manual test: the preconditions, the numbered steps and the expected result of each step.
- Describe only the tests and their procedures. Do not write a test result, the state of a test (e.g. done, not done, passed, failed) or the date of a run.
- When you add, change or remove a test, update `STP.md` in the same commit.

## Test report

- Keep one test report in each project with an `sdd/` folder and with tests: `sdd/STR.md`. This applies to the full variant and to the service variant.
- Update `sdd/STR.md` only when all of these conditions apply:
  1. You are about to commit changes.
  2. The tests ran on these changes.
  3. The commit increases a version. This condition applies only to a project with versioned deliverables.
- Do not run the tests only to update `sdd/STR.md`.
- Each update replaces the full content of `sdd/STR.md`. Do not keep the results of an earlier run.
- Write only values that the test run gave. Take the line coverage from the coverage report of the run.
- Do not write a manual test into `sdd/STR.md`.
- Commit `sdd/STR.md` together with the changes.
- Do not let CI write `sdd/STR.md`.

## Requirement trace

- Keep `sdd/TRACE.md` in each project with `sdd/SRS.md`.
- Map each requirement and each UI entry to its place, as the template says. Keep the map correct at each commit.
- Do not describe behaviour or design in `TRACE.md`. The prohibition of classes in the SDD does not apply to the map of `TRACE.md`.

## Open issues

- Write open work about a subject of an SDD document as an entry in the section "Open issues" of that document. This needs the same confirmation of the user as each other record of open work.
- Give the entry the next free ID of the document. Link its GitHub issue. Write the text in the entry only if the project has no GitHub issues.
- Do not write **MISSING:**. At the place of the content that is not known, write the ID of the entry.
- When the open issue is solved, remove the entry and each reference to its ID.
- `ADL.md`, an ADR and `STR.md` have no such section.

## Values

- Write each value (a limit, a time, a default) as an uppercase name, e.g. `RETRY_COUNT`.
- Define each name with its default in the "Default values" section of one SDD document: the
  first document that uses the value.
- In other documents, use the same name. Do not define it again. Refer to the document that
  defines it.
- In the text, write the default and the unit in parentheses after the name, e.g.
  `RETRY_COUNT (3)`, `SOME_TIMEOUT (1000 ms)`. Do not do this in the "Default values" table
  and in code blocks.
- When a default changes, update each occurrence of the name.

## Components

This section applies only to a project that keeps its components in separate folders. If
the repository has a rule that defines components, use its definition.

- Do not apply the workflow to a component. Update the SDD of the parent project.
- Create an `sdd/` folder in a component only with the explicit confirmation of the user.
