# SDD templates

Templates for the SDD (SW Development Documents) of a project. For the process and the role of each document, see [workflow.md](workflow.md).

## Use

Copy the files of `templates/` into `[project]/sdd/`. Delete each block between `<!-- guide -->` and `<!-- /guide -->`. For the service variant, copy only the documents that [workflow.md](workflow.md) lists for it. Put each ADR into `[project]/sdd/adr/ADR-[yyyymmdd]-[topic].md` ([ADR.md](templates/ADR.md)). Select the requirement format of SRS, as [workflow.md](workflow.md) says.

## Check the diagrams

`run.sh check-diagrams FILE...` parses each Mermaid block of the files with the parser of Mermaid. For each diagram that
is not valid, it prints the line and the reason. The exit code is then 1. The first run downloads Node.js and the
packages into this folder.

## Templates

The templates are version 2. Each template has a line with its version.

- [PRD.md](templates/PRD.md) — product requirements: what and why, user stories, drivers, constraints
- [SRS.md](templates/SRS.md) — required behaviour of the system (EARS or structured), the user interface and the story map
- [QAS.md](templates/QAS.md) — quality attribute scenarios and their map to PRD
- [DESIGN.md](templates/DESIGN.md) — architecture (C4 levels 1 to 3), constraints, architecture choices, interfaces, key flows, data, deployment
- [TRACE.md](templates/TRACE.md) — the place of each requirement in the design and in the code
- [STP.md](templates/STP.md) — the complete test plan
- [STR.md](templates/STR.md) — the report of the last test run
- [ADR.md](templates/ADR.md) — one architecture decision and its reasons
- [ADL.md](templates/ADL.md) — log of the design decisions

## Tests

`run.sh test` runs the tests of the checker.
