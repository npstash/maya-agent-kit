# System Test Report (STR) — [system name]

The result of the last test run of the project. The document has no history: each update replaces its full content. Write only the values of one test run. Identify each test as STP does.

## 1. Test run

Give the commit that the tests ran on. If the work tree had changes that were not committed, give the parent commit and add "+ changes". Write one "Version" line for each versioned deliverable. If the project has no versioned deliverable, delete the "Version" line.

| Item | Value |
| --- | --- |
| Commit | [commit id] |
| Version of [deliverable] | [X.Y.Z] |
| Date of the test run | [yyyy-mm-dd] |

## 2. Results

Tests passed: [count]

### 2.1 Failed tests

If no test failed, write "None." and delete the table.

| Test | Info |
| --- | --- |
| [test] | [short info about the failure] |

### 2.2 Skipped tests

If no test was skipped, write "None." and delete the table.

| Test | Reason |
| --- | --- |
| [test] | [short reason] |

## 3. Line coverage

The line coverage that the test run measured. Write one line for each component of DESIGN.

| Scope | Line coverage |
| --- | --- |
| Project | [NN %] |
| [component] | [NN %] |
