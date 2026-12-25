# Tests and CI

- Put the tests of each project, component and tool into its `tests/` folder.
- `run.sh test` makes the runtime, installs the test dependencies and runs all tests.
- `run.sh test` measures the line coverage of the tests. It writes the detailed report into `.local_assets/coverage/` of the item.
- If a project has more than one test run, e.g. one for each component, `run.sh test` at the root of the project runs each of them. It writes one report with the union of the coverage of all runs into `.local_assets/coverage/` of the project.
- The test framework of the runtime must also run the tests directly, e.g. `.venv/bin/python -m pytest`.
- Make the tests pass on the GitHub runner, on Ubuntu and on WSL.
- Start from the [templates](tests-and-ci/). They put the output of the tests into
  `.local_assets/` of the item.
- Each repository has `.github/workflows/tests.yml`, a copy of [this one](../.github/workflows/tests.yml).
  It runs `run.sh test` in each folder with `tests/` and `run.sh`.

## Tests of a change

- Write a test for each bug fix. Make sure that the test fails without the fix.
- Do not delete or weaken a test to make it pass. Change a test only if the user confirmed the change of the behaviour.

## Test doubles

- Test against the real API of another repository. Do not copy its code.
- The owner of an API supplies a verified fake of each API that it exposes, and a contract suite. The owner runs
  the suite against the fake. An implementation of the API runs it against its own code: this tests only its own code.
- In a unit test, use only test doubles: a verified fake, or a mock made from the real API.
- A test covers only its own project. A test that runs the real code of a dependency, or a real dependency, is an integration test. Write an integration test only in a project with an SRS, and only for a direct dependency.

## Target environment

- Mark each test that needs something from the target environment with `target`. Add a mark `target_<item>` for each required specific item. Do not run these tests where the required target item is not available.
