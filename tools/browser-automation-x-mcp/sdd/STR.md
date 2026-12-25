# System Test Report (STR) — browser-automation-x-mcp

**SDD template version:** 2

## 1. Test run

| Item | Value |
| --- | --- |
| Commit | b77b46f6073c2e1356360301a6e7a2bb12a16d7b + changes |
| Version of browser-automation-x-mcp | 0.1.4 |
| Date of the test run | 2026-12-25 |

## 2. Results

| Test framework | Tests passed |
| --- | --- |
| Node.js test runner | 176 |

### 2.1 Failed tests

None.

### 2.2 Expected failures

None.

### 2.3 Skipped tests

| Test | Reason |
| --- | --- |
| `tests/unit/server.test.ts::tmpDirForChromium / gives the tool folder first if it can hold the socket` | The path of the tool folder is too long for the socket of Chromium. |

## 3. Line coverage

| Scope | Line coverage |
| --- | --- |
| Project | 85.81 % |
| `playwright/src/` | 89.63 % |
| `playwright/src/autofill.ts` | 93.83 % |
| `playwright/src/chrome-prefs.ts` | 100.00 % |
| `playwright/src/config.ts` | 87.43 % |
| `playwright/src/lanes.ts` | 97.35 % |
| `playwright/src/mcp-server.ts` | 96.78 % |
| `playwright/src/page-code.ts` | 37.91 % |
| `playwright/src/page-scripts.ts` | 96.00 % |
| `playwright/src/result-files.ts` | 98.93 % |
| `playwright/src/run-code.ts` | 100.00 % |
| `playwright/src/server.ts` | 93.33 % |
| `playwright/src/session.ts` | 100.00 % |
| `playwright/src/storage-state.ts` | 100.00 % |
| `playwright/src/xvfb.ts` | 93.41 % |
| `playwright/src/setup/` | 41.25 % |
| `playwright/src/setup/syslibs.ts` | 41.25 % |
| `plugins/approval-plugin/approve-dialog/` | 100.00 % |
| `plugins/approval-plugin/approve-dialog/index.ts` | 100.00 % |
| `plugins/approval-plugin/approve-https/` | 98.15 % |
| `plugins/approval-plugin/approve-https/index.ts` | 98.14 % |
| `plugins/common/discovery/` | 98.50 % |
| `plugins/common/discovery/index.ts` | 98.49 % |
| `plugins/common/files/` | 100.00 % |
| `plugins/common/files/index.ts` | 100.00 % |
| `plugins/dom-classifier/discovery/` | 38.82 % |
| `plugins/dom-classifier/discovery/index.ts` | 38.82 % |
| `plugins/dom-classifier/heuristic/` | 46.84 % |
| `plugins/dom-classifier/heuristic/index.ts` | 46.83 % |
| `plugins/key-value-source/values/` | 100.00 % |
| `plugins/key-value-source/values/index.ts` | 100.00 % |
| `plugins/key-value-source/vault/` | 100.00 % |
| `plugins/key-value-source/vault/index.ts` | 100.00 % |
| `plugins/match-strategy/propagate/` | 100.00 % |
| `plugins/match-strategy/propagate/index.ts` | 100.00 % |
| `plugins/page-script/discovery/` | 68.97 % |
| `plugins/page-script/discovery/index.ts` | 99.06 % |
| `plugins/page-script/discovery/page.ts` | 29.01 % |
| `src/` | 97.85 % |
| `src/hosts.ts` | 100.00 % |
| `src/json.ts` | 91.80 % |
| `src/logger.ts` | 95.57 % |
| `src/paths.ts` | 100.00 % |
| `src/server-config.ts` | 100.00 % |
| `src/hosts/` | 100.00 % |
| `src/hosts/host-policy.ts` | 100.00 % |
| `src/hosts/patterns.ts` | 100.00 % |
| `src/plugins/` | 77.08 % |
| `src/plugins/approval-plugin.ts` | 100.00 % |
| `src/plugins/dom-classifier.ts` | 0.00 % |
| `src/plugins/host.ts` | 95.68 % |
| `src/plugins/key-value-source.ts` | 100.00 % |
| `src/plugins/match-strategy.ts` | 0.00 % |
| `src/plugins/page-info.ts` | 100.00 % |
| `src/plugins/page-script.ts` | 0.00 % |
| `src/plugins/plugin.ts` | 100.00 % |
