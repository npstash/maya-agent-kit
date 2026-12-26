# Requirement Trace (TRACE) — browser-automation-x-mcp

**SDD template version:** 2

## Terms

None.

## 1. Requirements

| Requirement | Container | Component | Module |
| --- | --- | --- | --- |
| REQ-001 | Server process | Call pipeline | `playwright/src/mcp-server.ts` |
| REQ-002 | Server process | MCP server | `playwright/src/mcp-server.ts` |
| REQ-002 | Server process | Call pipeline | `playwright/src/mcp-server.ts` |
| REQ-003 | Server process | Entry point | `playwright/src/server.ts` |
| REQ-003 | Server process | MCP server | `playwright/src/mcp-server.ts` |
| REQ-003 | Server process | Lanes | `playwright/src/lanes.ts` |
| REQ-004 | Server process | Entry point | `playwright/src/config.ts` |
| REQ-004 | Server process | Lanes | `playwright/src/lanes.ts` |
| REQ-005 | Server process | MCP server | `playwright/src/mcp-server.ts` |
| REQ-005 | Server process | Call pipeline | `playwright/src/mcp-server.ts` |
| REQ-010 | Launcher | — | `run.sh` |
| REQ-011 | Launcher | — | `run.sh` |
| REQ-011 | Server process | Lanes | `playwright/src/lanes.ts` |
| REQ-012 | Launcher | — | `playwright/src/setup/syslibs.ts` |
| REQ-012 | Server process | Entry point | `playwright/src/config.ts` |
| REQ-013 | Launcher | — | `playwright/src/setup/syslibs.ts` |
| REQ-014 | Server process | Entry point | `playwright/src/config.ts` |
| REQ-014a | Server process | Call pipeline | `playwright/src/result-files.ts` |
| REQ-014b | Server process | Lanes | `playwright/src/lanes.ts` |
| REQ-014c | Server process | Call pipeline | `playwright/src/result-files.ts` |
| REQ-014d | Server process | Call pipeline | `playwright/src/mcp-server.ts` |
| REQ-014d | Server process | Call pipeline | `playwright/src/result-files.ts` |
| REQ-015 | Server process | Xvfb starter | `playwright/src/config.ts` |
| REQ-016 | Server process | Lanes | `playwright/src/chrome-prefs.ts` |
| REQ-016 | Server process | Lanes | `playwright/src/lanes.ts` |
| REQ-017 | Launcher | — | `playwright/src/setup/syslibs.ts` |
| REQ-017 | Launcher | — | `playwright/src/xvfb.ts` |
| REQ-018 | Server process | Xvfb starter | `playwright/src/xvfb.ts` |
| REQ-018 | Server process | Lanes | `playwright/src/lanes.ts` |
| REQ-019 | Server process | Entry point | `playwright/src/config.ts` |
| REQ-019 | Server process | Server config | `src/server-config.ts` |
| REQ-019 | Server process | Hosts | `src/hosts.ts` |
| REQ-020 | Server process | Tool switches | `src/server-config.ts` |
| REQ-020 | Server process | MCP server | `playwright/src/mcp-server.ts` |
| REQ-021 | Server process | Tool switches | `src/server-config.ts` |
| REQ-021 | Server process | Call pipeline | `playwright/src/mcp-server.ts` |
| REQ-030 | Server process | Form fill | `playwright/src/autofill.ts` |
| REQ-030 | Server process | Page code | `playwright/src/page-code.ts` |
| REQ-030a | Server process | Form fill | `playwright/src/autofill.ts` |
| REQ-031 | Server process | Plugin host | `src/plugins/host.ts` |
| REQ-031 | Server process | Server config | `src/server-config.ts` |
| REQ-031a | Server process | Plugin host | `src/plugins/host.ts` |
| REQ-031b | Server process | Form fill | `playwright/src/autofill.ts` |
| REQ-031b | Server process | Page code | `playwright/src/page-code.ts` |
| REQ-031c | Server process | Form fill | `playwright/src/autofill.ts` |
| REQ-031d | Server process | Plugin host | `playwright/src/page-scripts.ts` |
| REQ-031e | Server process | Marks | `playwright/src/mcp-server.ts` |
| REQ-031e | Server process | Marks | `playwright/src/page-code.ts` |
| REQ-032 | Server process | Plugin host | `src/plugins/host.ts` |
| REQ-032a | Server process | Call pipeline | `playwright/src/mcp-server.ts` |
| REQ-034 | Server process | key-value-source | `plugins/key-value-source/vault/index.ts` |
| REQ-035 | Server process | key-value-source | `plugins/key-value-source/values/index.ts` |
| REQ-036a | Server process | approval-plugin | `plugins/approval-plugin/approve-dialog/index.ts` |
| REQ-036b | Server process | approval-plugin | `plugins/approval-plugin/approve-https/index.ts` |
| REQ-036c | Server process | Plugin host | `src/plugins/host.ts` |
| REQ-036c | Server process | Form fill | `playwright/src/autofill.ts` |
| REQ-037 | Server process | Hosts | `src/hosts.ts` |
| REQ-038 | Server process | Form fill | `playwright/src/autofill.ts` |
| REQ-038 | Server process | Page code | `playwright/src/page-code.ts` |
| REQ-039 | Server process | page-script | `plugins/page-script/discovery/page.ts` |
| REQ-039 | Server process | page-script | `plugins/page-script/discovery/index.ts` |
| REQ-039a | Server process | page-script | `plugins/page-script/discovery/index.ts` |
| REQ-039a | Server process | page-script | `plugins/common/discovery/index.ts` |
| REQ-039b | Server process | dom-classifier | `plugins/dom-classifier/discovery/index.ts` |
| REQ-039c | Server process | dom-classifier | `plugins/dom-classifier/heuristic/index.ts` |
| REQ-039d | Server process | match-strategy | `plugins/match-strategy/propagate/index.ts` |
| REQ-040 | Server process | Host policy | `src/hosts/host-policy.ts` |
| REQ-040 | Server process | Call pipeline | `playwright/src/mcp-server.ts` |
| REQ-041 | Server process | Call pipeline | `playwright/src/mcp-server.ts` |
| REQ-041 | Server process | Host policy | `src/hosts/host-policy.ts` |
| REQ-042 | Server process | Host policy | `src/hosts/host-policy.ts` |
| REQ-042 | Server process | Hosts | `src/hosts.ts` |
| REQ-042 | Server process | MCP server | `playwright/src/mcp-server.ts` |
| REQ-043 | Server process | Server config | `src/paths.ts` |
| REQ-050 | Server process | Logger | `src/logger.ts` |
| REQ-051 | Server process | Logger | `src/logger.ts` |
| REQ-060 | Server process | Call pipeline | `playwright/src/mcp-server.ts` |
| REQ-060 | Server process | Lanes | `playwright/src/lanes.ts` |
| REQ-061 | Server process | Call pipeline | `playwright/src/mcp-server.ts` |
| REQ-061 | Server process | Lane session | `playwright/src/session.ts` |
| REQ-061 | Server process | Lanes | `playwright/src/lanes.ts` |
| REQ-062 | Server process | Lanes | `playwright/src/lanes.ts` |
| REQ-063 | Server process | Call pipeline | `playwright/src/mcp-server.ts` |
| REQ-063 | Server process | Lanes | `playwright/src/lanes.ts` |
| REQ-064 | Server process | Storage state | `playwright/src/storage-state.ts` |
| REQ-064 | Server process | Lanes | `playwright/src/lanes.ts` |
| REQ-065 | Server process | Lanes | `playwright/src/lanes.ts` |
| REQ-065 | Server process | Xvfb starter | `playwright/src/xvfb.ts` |
| REQ-066 | Server process | Lanes | `playwright/src/lanes.ts` |
| UI-02 | Server process | Call pipeline | `playwright/src/mcp-server.ts` |
| UI-02 | Server process | Tool switches | `src/server-config.ts` |
| UI-03 | Server process | approval-plugin | `plugins/approval-plugin/approve-dialog/index.ts` |

## 2. Open issues

None.
