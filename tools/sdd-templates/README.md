# SDD templates

Templates for the SDD (SW Development Documents) of a project. For the process and the role of each document, see [workflow.md](workflow.md).

## Use

Copy the files of `templates/` into `[project]/sdd/`. Delete each block between `<!-- guide -->` and `<!-- /guide -->`. For the service variant, copy only the documents that [workflow.md](workflow.md) lists for it. Put each ADR into `[project]/sdd/adr/ADR-[yyyymmdd]-[topic].md` ([ADR.md](templates/ADR.md)). Select the requirement format of SRS, as [workflow.md](workflow.md) says.

## Check the diagrams

`run.sh check-diagrams FILE...` parses each Mermaid block of the files with the parser of Mermaid. For each diagram that
is not valid, it prints the line and the reason. The exit code is then 1. The first run downloads Node.js and the
packages into this folder.

## Check the trace

`run.sh check-trace SDD_FOLDER` checks the `sdd/` folder of one project against the templates. It prints one line for each
finding, then a line with the counts:

- `file:line: error: text` is a defect that the check proves. The exit code is then 1.
- `file:line: verify: text` is an item that the check cannot prove. A person or an agent must check it.

A project without `SRS.md` is the service variant. The check then skips the documents that the variant does not have.

| Group | Errors |
| --- | --- |
| skeleton | A document of the variant is missing. A guide block of the template is in a document. The line of the template version is missing. A document has text before its first section, and the template has none there. A top-level section of the template is missing, is not at its place, or the template does not have it. |
| ids | An ID has two definitions. A document names an ID that the document of the ID does not define. A document names an ID of a document that is not before it, or has a link to such a document. For the IDs and the links, the order is PRD, then SRS and QAS, then DESIGN, then STP, then TRACE. QAS can have a link to SRS in its section "Default values". An ID after the name of a project and a colon, e.g. `gustav_voice_code:REQ-169`, is an ID of an other project: the check does not read it. Two documents define the same term: the error is in the later document and names the first one. Only for the terms, the order is PRD, SRS, QAS, DESIGN, TRACE, STP. |
| maps | The story map does not name a story, a requirement or a UI entry. The PRD map does not name a story, a driver, a constraint or a scenario. The constraint map does not name a constraint, or it names a section that does not exist. A scenario has no architecture choice, or a choice has no scenario. TRACE does not name a requirement or a UI entry. A row of TRACE has a cell after the module. The container of a row of TRACE is not in sections 3 and 4 of DESIGN, or its component is not in section 5 and not in section 6.2. No row of STP names a requirement or a scenario. A test is in two rows of STP. A row of STP names a section of DESIGN, e.g. `DESIGN 8.3`, that does not exist. |
| paths | A relation of the diagrams of DESIGN sections 3 and 4 has no message between the same two elements in a sequence diagram of section 7 or 2. A participant of such a sequence diagram does not have the name of an element of sections 3 to 5. A relation to a node of the class `utility` needs no message. A relation between two nodes of the class `external` needs no message. A dotted arrow is a dependency: it needs no message. A message of an element inside a subgraph counts for the subgraph. |
| files | A module of TRACE or a test file of STP does not exist. A path starts at the folder of the project or at the root of the repository. The ID of an open issue of TRACE as the module is no path. |

The verify lines are:

- a section number in the constraint map;
- an entry of "Terms" that its document does not use outside the section "Terms". A use of one name of the entry is sufficient. The definition of an other entry of the same list is a use. For DESIGN, the files of `design/` are a use;
- a requirement of TRACE with the ID of an open issue as its module, and an architecture choice or a key flow with a line "Not implemented";
- a key flow with no sequence diagram and no state diagram, or with a diagram of an other type;
- an item in "Verifies" of STP or in the link line of a key flow that is no ID, no `DESIGN <section>`, no `internal`, no `none` and no name of sections 3 to 6 of DESIGN (an element, an operation, an interface, a heading or a code span of section 6). The items are the parts between the commas. An item can have a detail after a colon: the check does not read the parts after such an item;
- a test of STP whose name is not literal in its file or that has no file;
- an open issue with a GitHub issue;
- a link or a path to a file of the `sdd/` folder of an other project, and a section number after a name in capital letters or in a code span, e.g. "design of the Agent Broker, section 6.1". A term, a container and a component of the project give no line, if the name is no element of section 3 of DESIGN;
- a statement about a log line in SRS or DESIGN: a level in capital letters (`WARNING`, `ERROR`, `INFO`, `DEBUG`), "logs" with a code span, "logs a warning", "logs an error", and "with the level" before a code span. The check gives one line for each line of the document. It does not read a code span, a level in parentheses, a table cell with only a level, and a section whose heading has the word "log", "logs", "logging" or "audit";
- a test report without the line of the template version. The check reads no more of such a report: the report changes only with a test run.

The check reads the tests of STP only in its numbered sections: a table in "Test environment" is no table of tests.

The check compares names without case. A term is the bold name of an entry of "Terms": `A / B` is two names. A use
of a term is the exact name, also with the ending `s` or `es`. The check does not find a term that no document
defines, or a different word form. It does not find a second entry for a term in the same document. It does not read a
name that the text of an entry gives, e.g. "It is also named B". It does not find a term that a document uses before the
document of its definition. It reads only the first line of a diagram label, without punctuation at its end. It
does not read the ADRs, the ADL and STR for IDs and links. It does not read an ID in the target of a link, in a code span
with a path, or next to `_`. A comment and a horizontal rule are not text. It does not read a node of a diagram with the
form `A@{ ... }`.

A copy of the templates without the guide blocks gives errors only for its placeholders: the module `[path]` of TRACE and the
rows of STP, which name no requirement and no scenario.

## Templates

The templates are version 2. Each template has a line with its version.

- [PRD.md](templates/PRD.md) — product requirements: what and why, user stories, drivers, constraints
- [SRS.md](templates/SRS.md) — required behaviour of the system (EARS or structured), the user interface and the story map
- [QAS.md](templates/QAS.md) — quality attribute scenarios and their map to PRD
- [DESIGN.md](templates/DESIGN.md) — architecture (C4 levels 1 to 3), constraints, architecture choices, interfaces, key flows, data, deployment
- [TRACE.md](templates/TRACE.md) — the place of each requirement in the design and in the code
- [STP.md](templates/STP.md) — the test environment and the complete test plan
- [STR.md](templates/STR.md) — the report of the last test run
- [ADR.md](templates/ADR.md) — one architecture decision and its reasons
- [ADL.md](templates/ADL.md) — log of the design decisions

## Tests

`run.sh test` runs the tests of the checker.
