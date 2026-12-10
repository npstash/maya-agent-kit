# Code standards

This rule covers Python and TypeScript. It does not cover shell scripts. Do not add a linter for a shell script.

- Give a type to each parameter, return value, field, constant and exported value.
- JavaScript: write TypeScript in strict mode. Do not write new `.js` files.
- Python: write type hints.
- Declare an exposed interface separately from its implementation only if two implementations exist,
  e.g. a real one and a verified fake. An exposed interface is an API that another component, project
  or process uses.

## Arguments

- Python: give each argument by name, e.g. `store.get_secret(vault="v", system="s", key="k")`.

## Strings

- Do not put into a string what the language or the type checker can check: an attribute, a field,
  a parameter, a function, a type, or the key of a fixed structure.
- Use a class, a dataclass, an enum or a parameter for it. Examples of a violation:
  `getattr(obj, "port")`, `conf.get("server.port")`, a tuple key `("Example Entry", "token")` for a record.
- Convert external data (JSON, YAML, environment) into typed objects where it enters the code.

## Structure

- Write the simplest structure that the callers need: a function, a parameter, a dataclass. Keep it readable.
- Add a class hierarchy, an interface, a pattern or an extension point only for a known caller that needs it.
  A known caller exists in the code, or a requirement, a plan, an issue or the user names it. Name that caller
  in the review or in the PR.
- When a problem needs a structure, use a known pattern.

## Interfaces

- Name each exposed interface after its role for the caller, e.g. "credential store". Do not
  name it after its mechanism, e.g. "chain" or "bridge".
- Hide the internal structure behind the interface. Do not export internal parts, e.g. the
  handlers of a chain.
- Let the caller select a behaviour with a method or a parameter. Do not make the caller select
  an implementation class.
- Give each frequent configuration a preset that returns the finished object.
- Keep the construction out of the product. A product does not give its own builder or factory.

## Comments

- Write in a comment only what the code does and why.
- Do not refer to a decision, an ADL entry, an ADR, a document, an SDD, a rule or another
  earlier artifact.

## Same code for the type checker and the run

- Python: do not use `TYPE_CHECKING`. Import each name of an annotation with a usual import.
- If this import makes an import cycle, move the types into a separate module.
- If this import loads a package that is optional at run time, use a `Protocol` or `object`.
- Outside of tests, do not use `assert` to narrow a type. `python -O` removes each `assert`.
  Use `if not isinstance(...): raise ...`.

## Checks

- Check the types with a type checker, e.g. `tsc --noEmit` in strict mode.
- Find each explicit `any` or `Any` with a lint.
- Make each check a test of `run.sh test`. For Python, start from `mypy.ini` and
  `test_types.py` in the [templates](tests-and-ci/).
- In a project with test phases, the checks are the static analysis phase. See section
  "Verification" of the [SDD workflow](../tools/sdd-templates/workflow.md).
