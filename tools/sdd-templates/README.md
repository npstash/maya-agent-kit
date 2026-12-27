# SDD templates

Templates for the SDD (SW Development Documents) of a project. For the process and the role of each document, see [workflow.md](workflow.md).

## Use

Copy the files of `templates/` into `[project]/sdd/`. Delete each block between `<!-- guide -->` and `<!-- /guide -->`. For a service SDD, copy only the documents that [workflow.md](workflow.md) lists for it. Put each ADR into `[project]/sdd/adr/ADR-[yyyymmdd]-[topic].md` ([ADR.md](templates/ADR.md)). Select the requirement format of SRS, as [workflow.md](workflow.md) says.

## Check the diagrams

`run.sh check-diagrams FILE...` parses each Mermaid block of the files with the parser of Mermaid. For each diagram that
is not valid, it prints the line and the reason. The exit code is then 1. The first run downloads Node.js and the
packages into this folder.

## Check the trace

`run.sh check-trace SDD_FOLDER` checks the `sdd/` folder of one project against the templates. It prints one line for each
finding, then a line with the counts:

- `file:line: error: text` is a defect that the check proves. The exit code is then 1.
- `file:line: verify: text` is an item that the check cannot prove. A person or an agent must check it.

The line of the template version of `PRD.md` gives the variant: `2/Service` is a service SDD. The check then skips the documents that a service SDD does not have.

| Group | Errors |
| --- | --- |
| skeleton | A document of the variant is missing. A service SDD has `SRS.md`. A guide block of the template is in a document. The line of the template version is missing, or it is not the line of the variant: `2/Service` in a service SDD for a template with a text for the service SDD, else `2`. A document has text before its first section, and the template has none there. A top-level section of the template is missing, is not at its place, or the template does not have it. DESIGN or a file of `design/` has a line with the bold label "Not implemented", outside a code block. |
| ids | An ID has two definitions. A document names an ID that the document of the ID does not define. A document names an ID of a document that is not before it, or has a link to such a document. For the IDs and the links, the order is PRD, then SRS and QAS, then DESIGN, then STP, then TRACE. QAS can have a link to SRS in its section "Default values". An ID after the name of a project and a colon, e.g. `gustav_voice_code:REQ-169`, is an ID of an other project: the check does not read it. Two documents define the same term: the error is in the later document and names the first one. Only for the terms, the order is PRD, SRS, QAS, DESIGN, TRACE, STP. |
| maps | The PRD map of SRS does not name a story, a driver, a requirement or a UI entry. The PRD map of QAS does not name a driver, a constraint or a scenario. It has a row for a story. The PRD map of DESIGN does not name a driver or a constraint. It names a section that does not exist. A driver has "none" in each map that lists it. A scenario has no architecture choice, or a choice has no scenario. TRACE does not name a requirement or a UI entry. In a service SDD, an item of TRACE is no item of section 6 or 8 of DESIGN. A row of TRACE has a cell after the module. The container of a row of TRACE is not in sections 3 and 4 of DESIGN, or its component is not in section 5 and not in section 6.2. A row of TRACE with the container `host` has a component, or it has no path as its module. Section 9 of DESIGN does not name the library of a module `library <name>` of TRACE. No row of STP names a requirement, a UI entry or a scenario. An item of STP is no requirement, UI entry or scenario, and no item of DESIGN 6, 8 or 9. A row of STP names no test and no open issue. A row of STP or of TRACE names a section of DESIGN, e.g. `DESIGN 8.3`, that does not exist. |
| paths | A relation of the diagrams of DESIGN sections 3 and 4 has no message between the same two elements in a sequence diagram of section 7 or 2. A participant of such a sequence diagram does not have the name of an element of sections 3 to 5. A relation to a node of the class `utility` needs no message. A relation between two nodes of the class `external` needs no message. A dotted arrow is a dependency: it needs no message. A message of an element inside a subgraph counts for the subgraph. |
| files | A module of TRACE does not exist. A path of a test of STP does not exist: a file or a folder. A path starts at the folder of the project or at the root of the repository. The ID of an open issue of TRACE as the module is no path. A module `library <name>` is no path. |

The verify lines are:

- a section number in the PRD map of DESIGN;
- a constraint or a design constraint with "none" in each map that lists it;
- an item of sections 6.1, 6.2 and 8 of DESIGN that no row of STP names. An item of section 9 needs no row. The items of a section are its numbered subsections. A section with no numbered subsection is one item, if it has content other than "None.". A row names an item with its number or with a subsection of it, alone or with a topic. In a service SDD, the same for TRACE;
- a row of a table of items of DESIGN that no row of STP names. A row of STP names it with its first cell, e.g. `DESIGN 6.2: Order service`. Rows with the same first cell are one item. For a table with one item, a row for the section is sufficient. In a service SDD, the same for TRACE;
- a topic of a section of DESIGN 6 or 8 that no row of STP names. The check gives this line only if a row of STP names an other topic of the same section. The topic "Known limits" gives no such line, and a row with this topic does not count;
- a topic of an item, e.g. `DESIGN 6.1.1: Heartbeat`, that is no name of the section. A name is a heading with no number, or the bold start of a paragraph or of a list item. The first cell of a row of a table of items is a name too;
- an entry of "Terms" that its document does not use outside the section "Terms". A use of one name of the entry is sufficient. The definition of an other entry of the same list is a use. For DESIGN, the files of `design/` are a use;
- an item of TRACE with the ID of an open issue as its module;
- an open issue of DESIGN with "not implemented", "no … is implemented" or "has no code" in its first line. Such an entry can be a missing implementation: TRACE and STP hold it, not DESIGN;
- a key flow with no sequence diagram and no state diagram, or with a diagram of an other type;
- an item in the link line of a key flow that is no ID, no `DESIGN <section>`, no `none` and no name of sections 3 to 6 of DESIGN (an element, an operation, an interface, a heading or a code span of section 6). The items are the parts between the commas. An item can have a detail after a colon: the check does not read the parts after such an item;
- a test function of STP whose name is not literal in its file. The check reads the name after the last `::`, without a part in brackets or in parentheses. A name with ` / ` or ` > ` is a suite and a test: each part must be literal;
- an open issue with a GitHub issue;
- a link or a path to a file of the `sdd/` folder of an other project, and a section number after a name in capital letters or in a code span, e.g. "design of the Agent Broker, section 6.1". A term, a container and a component of the project give no line, if the name is no element of section 3 of DESIGN;
- a statement about a log line in SRS or DESIGN: a level in capital letters (`WARNING`, `ERROR`, `INFO`, `DEBUG`), "logs" with a code span, "logs a warning", "logs an error", and "with the level" before a code span. The check gives one line for each line of the document. It does not read a code span, a level in parentheses, a table cell with only a level, and a section whose heading has the word "log", "logs", "logging" or "audit";
- a test report without the line of the template version. The check reads no more of such a report: the report changes only with a test run.

The check reads the items of STP only in its numbered sections, in each table whose first column is "Item". A test is a code span in the column "Tests". An ID outside a code span is a manual test or an open issue. A heading with `M-[NN]` defines a manual test. The check does not read the tests in the code. It does not find a test that no row names. It does not check that a test verifies its item.

An item of DESIGN has one of three forms: `DESIGN <section>`, `DESIGN <section>: <topic>` and `DESIGN <section>: <first cell>`. A table of items is a table whose rows are items. Its first column has one of these headers: "Container", "Component", "Port", "Part". The check compares the header without code marks. A table with an other header gives no items, e.g. a table of operations, functions, fields, messages or states. A table of items is only in sections 6.1 and 6.2 of `DESIGN.md` and their numbered subsections. The table must be before the first topic and the first numbered subsection of its section. A table after a topic is a part of the topic. The check compares the first cell without code marks and without a part in parentheses at its end. Thus `Path guard` and `Path guard (peercred-rpc)` name the row ``Path guard (`peercred-rpc`)``. For the verify lines, a topic of a numbered subsection is no topic of the section that holds the subsection.

A row of TRACE has two forms for an implementation that is no code of the repository in a container:

- `library <name>` as the module: a library provides the component. The check reads the name with or without code marks. Section 9 of `DESIGN.md` must have the name as a word, without case. A letter, a digit, `_` or `-` next to the name makes a different word: `maya-creds` is not in `maya-creds-daemon`.
- `host` as the container: the implementation runs outside each container, e.g. a host script or the files of a package. The component is "—". The module is a path that exists, or the ID of an open issue. If DESIGN has a container with the name "Host", `host` is that container.

The check compares names without case. A term is the bold name of an entry of "Terms": `A / B` is two names. A use
of a term is the exact name, also with the ending `s` or `es`. The check does not find a term that no document
defines, or a different word form. It does not find a second entry for a term in the same document. It does not read a
name that the text of an entry gives, e.g. "It is also named B". It does not find a term that a document uses before the
document of its definition. It reads only the first line of a diagram label, without punctuation at its end. It
does not read the ADRs, the ADL and STR for IDs and links. It does not read an ID in the target of a link, in a code span
with a path, or next to `_`. A comment and a horizontal rule are not text. It does not read a node of a diagram with the
form `A@{ ... }`.

A copy of the templates without the guide blocks gives errors only for its placeholders: the module `[path]` of TRACE and the
paths of the tests of STP.

## Templates

The templates are version 2. Each template has a line with its version.

- [PRD.md](templates/PRD.md) — product requirements: what and why, user stories, drivers, constraints
- [SRS.md](templates/SRS.md) — required behaviour of the system (EARS or structured), the user interface and the map to PRD
- [QAS.md](templates/QAS.md) — quality attribute scenarios and their map to PRD
- [DESIGN.md](templates/DESIGN.md) — architecture (C4 levels 1 to 3), constraints, the map to PRD, architecture choices, interfaces, key flows, data, deployment
- [TRACE.md](templates/TRACE.md) — the place of each requirement in the design and in the code. In a service SDD: of each item of the interfaces and the data
- [STP.md](templates/STP.md) — the test environment and the tests of each item, by test procedure
- [STR.md](templates/STR.md) — the report of the last test run
- [ADR.md](templates/ADR.md) — one architecture decision and its reasons
- [ADL.md](templates/ADL.md) — log of the design decisions

## Tests

`run.sh test` runs the tests of the checker.
