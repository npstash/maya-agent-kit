# SDD templates

Templates for the SDD (SW Development Documents) of a project. For the process and the role of each document, see [workflow.md](workflow.md).

## Use

Copy the files of `templates/` into `[project]/sdd/`. For the service variant, copy only the documents that [workflow.md](workflow.md) lists for it. Put each ADR into `[project]/sdd/adr/ADR-[yyyymmdd]-[topic].md` ([ADR.md](templates/ADR.md)). Select the requirement format of SRS, as [workflow.md](workflow.md) says.

## Check the diagrams

`run.sh check-diagrams FILE...` parses each Mermaid block of the files with the parser of Mermaid. For each diagram that
is not valid, it prints the line and the reason. The exit code is then 1. The first run downloads Node.js and the
packages into this folder.

## Templates

- [PRD.md](templates/PRD.md) — product requirements: what and why
- [SRS.md](templates/SRS.md) — required behaviour of the system (EARS or structured) and the user interface
- [QAS.md](templates/QAS.md) — quality attribute scenarios
- [DESIGN.md](templates/DESIGN.md) — architecture (C4 levels 1 to 3), interfaces, data, deployment
- [STP.md](templates/STP.md) — the complete test plan
- [STR.md](templates/STR.md) — the report of the last test run
- [ADR.md](templates/ADR.md) — one architecture decision and its reasons
- [ADL.md](templates/ADL.md) — log of the design decisions

## Tests

`run.sh test` runs the tests of the checker.
