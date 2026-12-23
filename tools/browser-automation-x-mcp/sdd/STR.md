# System Test Report (STR) — browser-automation-x-mcp

## 1. Test run

| Item | Value |
| --- | --- |
| Commit | 86e6b8dd3940f4542f2869d7d04402fc0f435604 + changes |
| Version of browser-automation-x-mcp | 0.1.2 |
| Date of the test run | 2026-12-24 |

## 2. Results

Tests passed: 160

### 2.1 Failed tests

None.

### 2.2 Skipped tests

| Test | Reason |
| --- | --- |
| `tests/unit/server.test.ts::tmpDirForChromium / gives the tool folder first if it can hold the socket` | The path of the tool folder is too long for the socket of Chromium. |

## 3. Line coverage

| Scope | Line coverage |
| --- | --- |
| Project | 85.2 % |
| Call pipeline | 96.2 % |
| Lanes | 98.1 % |
| Lane session | 100.0 % |
| Storage state | 100.0 % |
| Server config and tool switches | 100.0 % |
| Hosts | 100.0 % |
| Host policy | 100.0 % |
| Form fill | 92.8 % |
| Page code and marks | 44.9 % |
| Plugin host | 79.7 % |
| Plugins | 79.2 % |
| Xvfb starter | 93.4 % |
| Entry point | 88.2 % |
| Logger | 95.5 % |
| Launcher | 41.2 % |
