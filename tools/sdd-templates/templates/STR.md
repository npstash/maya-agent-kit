# System Test Report (STR) — [system name]

**SDD template version:** 2

<!-- guide -->
The result of the last test run of the project. The document has no history: each update replaces its full content. Write only the values of one test run. Identify each test as STP does. Do not write manual tests here.
<!-- /guide -->

## 1. Test run

<!-- guide -->
Give the commit that the tests ran on. If the work tree had changes that were not committed, give the parent commit and add "+ changes". Write one "Version" line for each versioned deliverable. If the project has no versioned deliverable, delete the "Version" line.
<!-- /guide -->

| Item | Value |
| --- | --- |
| Commit | [commit id] |
| Version of [deliverable] | [X.Y.Z] |
| Date of the test run | [yyyy-mm-dd] |

## 2. Results

<!-- guide -->
Write the count that the test framework reports. Write one line for each test framework. "Checks passed" counts the checks that are not tests of a framework, e.g. a build task for the static analysis. If the project has no such check, delete the line.
<!-- /guide -->

| Test framework | Tests passed |
| --- | --- |
| [framework] | [count] |

Checks passed: [count]

### 2.1 Failed tests

<!-- guide -->
If no test failed, write "None." and delete the table.
<!-- /guide -->

| Test | Info |
| --- | --- |
| [test] | [short info about the failure] |

### 2.2 Expected failures

<!-- guide -->
Tests that the test code marks as an expected failure, and that failed. If there is none, write "None." and delete the table.
<!-- /guide -->

| Test | Reason |
| --- | --- |
| [test] | [short reason] |

### 2.3 Skipped tests

<!-- guide -->
Automatic tests that exist and did not run. Tests with the same reason can be one row with their count. If no test was skipped, write "None." and delete the table.
<!-- /guide -->

| Test | Reason |
| --- | --- |
| [test, or file and count] | [short reason] |

## 3. Line coverage

<!-- guide -->
The line coverage that the test run measured. Copy the values from the output of the coverage tool: the project, each folder and each file. If the project has more than one test run, the values are the union of all runs.
<!-- /guide -->

| Scope | Line coverage |
| --- | --- |
| Project | [NN %] |
| `[folder]/` | [NN %] |
| `[file]` | [NN %] |
