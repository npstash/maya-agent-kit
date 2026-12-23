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
- End the reply about a change with one line: `SDD: <section> (contradiction | coverage)` or `SDD: no change, <reason>`.

## Templates

The templates of the SDD documents are in [templates](../tools/sdd-templates/templates/).

- Each document can only contain required sections of its template. Do not add, rename or move a section of the template.
- Do not copy the guidance of a template into a document, e.g. "How to write a requirement", the examples and the placeholders.
- You can add a subsection to a section of the template. It must add details or group the content of its parent, and stay in the scope of its parent.
- If content fits no section of the template, ask the user. Change the structure only with the explicit approval of the user.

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
- After you change a diagram, run `run.sh check-diagrams <file>` of [sdd-templates](../tools/sdd-templates/README.md).

## Requirements and dependencies

- The project with the SRS is the root of the product requirements. Cover each requirement in its DESIGN.md or in an API of a direct dependency.
- Check that the APIs of the dependencies of a project give each behaviour that its own APIs need. Check the dependencies of each dependency in the same way.

## Quality attribute scenarios

- Write a scenario only if an architecture decision supports it directly, and a different decision breaks its measure.
- Before you add a scenario, name the architecture decision that supports it. If there is none, do not add the scenario.
- Do not write a scenario that each design meets with no effort, e.g. the time of a simple action in normal conditions.
- Do not write a scenario that only coding discipline, a library or a deployment setting meets.
- Write a required behaviour as a requirement, not as a scenario.

## Test plan

- Keep `sdd/STP.md` in each project with an `sdd/` folder, in the full variant and in the service variant.
- List each test of the project in it, in the category of the test, with its description and the item that it verifies.
- Write in each description what the test does, what it checks and the expected behaviour. Read the code of the test for it. Do not repeat the name of the test.
- Write the full procedure of each manual test: the preconditions, the numbered steps and the expected result of each step.
- Describe only the tests and their procedures. Do not write a test result, the state of a test (e.g. done, not done, passed, failed) or the date of a run.
- Do not link a GitHub issue from `STP.md`. Mark a planned test only with **MISSING:**.
- Do not write an issue that asks for a change of `STP.md` when the issue closes, e.g. a result or the removal of a link.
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
- Commit `sdd/STR.md` together with the changes.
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
- When a default changes, update each occurrence of the name.

## Components

This section applies only to a project that keeps its components in separate folders. If
the repository has a rule that defines components, use its definition.

- Do not apply the workflow to a component. Update the SDD of the parent project.
- Create an `sdd/` folder in a component only with the explicit confirmation of the user.
