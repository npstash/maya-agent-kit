# Requirement Trace (TRACE) — browser-automation-x-mcp

**SDD template version:** 2

## 1. Requirements

| Requirement | Container | Component | Module | Interface or class |
| --- | --- | --- | --- | --- |
| REQ-001 | Server process | Call pipeline | `playwright/src/mcp-server.ts` | `CallPipeline` |
| REQ-002 | Server process | MCP server | `playwright/src/mcp-server.ts` | `startServer` |
| REQ-002 | Server process | Call pipeline | `playwright/src/mcp-server.ts` | `CallPipeline` |
| REQ-003 | Server process | Entry point | `playwright/src/server.ts` | — |
| REQ-003 | Server process | MCP server | `playwright/src/mcp-server.ts` | `startServer` |
| REQ-003 | Server process | Lanes | `playwright/src/lanes.ts` | `Lanes` |
| REQ-004 | Server process | Entry point | `playwright/src/config.ts` | `takeConfigDir` |
| REQ-004 | Server process | Entry point | `playwright/src/config.ts` | `ignoredVariables` |
| REQ-004 | Server process | Lanes | `playwright/src/lanes.ts` | `Lanes` |
| REQ-005 | Server process | MCP server | `playwright/src/mcp-server.ts` | `startServer` |
| REQ-005 | Server process | Call pipeline | `playwright/src/mcp-server.ts` | `neutral` |
| REQ-005 | Server process | Call pipeline | `playwright/src/mcp-server.ts` | `forClient` |
| REQ-010 | Launcher | — | `run.sh` | — |
| REQ-011 | Launcher | — | `run.sh` | — |
| REQ-011 | Server process | Lanes | `playwright/src/lanes.ts` | `Lanes` |
| REQ-012 | Launcher | — | `playwright/src/setup/syslibs.ts` | `provideSystemLibraries` |
| REQ-012 | Server process | Entry point | `playwright/src/config.ts` | `processEnv` |
| REQ-013 | Launcher | — | `playwright/src/setup/syslibs.ts` | `provideSystemLibraries` |
| REQ-014 | Server process | Entry point | `playwright/src/config.ts` | — |
| REQ-014a | Server process | Call pipeline | `playwright/src/result-files.ts` | `fileInOutput` |
| REQ-014b | Server process | Lanes | `playwright/src/lanes.ts` | — |
| REQ-014c | Server process | Call pipeline | `playwright/src/result-files.ts` | `storeResult` |
| REQ-014d | Server process | Call pipeline | `playwright/src/mcp-server.ts` | `CallPipeline` |
| REQ-014d | Server process | Call pipeline | `playwright/src/result-files.ts` | `findEmptySnapshot` |
| REQ-015 | Server process | Xvfb starter | `playwright/src/config.ts` | `renderMode` |
| REQ-016 | Server process | Lanes | `playwright/src/chrome-prefs.ts` | `writeChromePrefs` |
| REQ-016 | Server process | Lanes | `playwright/src/lanes.ts` | `Lanes` |
| REQ-017 | Launcher | — | `playwright/src/setup/syslibs.ts` | `provideSystemLibraries` |
| REQ-017 | Launcher | — | `playwright/src/xvfb.ts` | `patchXkbBinDir` |
| REQ-018 | Server process | Xvfb starter | `playwright/src/xvfb.ts` | — |
| REQ-018 | Server process | Lanes | `playwright/src/lanes.ts` | `Lanes` |
| REQ-019 | Server process | Entry point | `playwright/src/config.ts` | `takeConfigDir` |
| REQ-019 | Server process | Server config | `src/server-config.ts` | `ServerConfigFile` |
| REQ-019 | Server process | Hosts | `src/hosts.ts` | `HostsFile` |
| REQ-020 | Server process | Tool switches | `src/server-config.ts` | `ToolsConfig` |
| REQ-020 | Server process | MCP server | `playwright/src/mcp-server.ts` | `startServer` |
| REQ-021 | Server process | Tool switches | `src/server-config.ts` | `ToolsConfig` |
| REQ-021 | Server process | Call pipeline | `playwright/src/mcp-server.ts` | `CallPipeline` |
| REQ-030 | Server process | Form fill | `playwright/src/autofill.ts` | `AutoFill` |
| REQ-030 | Server process | Page code | `playwright/src/page-code.ts` | `classifyPage` |
| REQ-030 | Server process | Page code | `playwright/src/page-code.ts` | `fillRefs` |
| REQ-030a | Server process | Form fill | `playwright/src/autofill.ts` | `AutoFill` |
| REQ-031 | Server process | Plugin host | `src/plugins/host.ts` | `PluginHost` |
| REQ-031 | Server process | Server config | `src/server-config.ts` | `parsePlugins` |
| REQ-031a | Server process | Plugin host | `src/plugins/host.ts` | `PluginHost` |
| REQ-031b | Server process | Form fill | `playwright/src/autofill.ts` | `AutoFill` |
| REQ-031b | Server process | Page code | `playwright/src/page-code.ts` | `classifyPage` |
| REQ-031c | Server process | Form fill | `playwright/src/autofill.ts` | `AutoFill` |
| REQ-031d | Server process | Plugin host | `playwright/src/page-scripts.ts` | `PageScripts` |
| REQ-031e | Server process | Marks | `playwright/src/mcp-server.ts` | `CallPipeline` |
| REQ-031e | Server process | Marks | `playwright/src/page-code.ts` | `markTargets` |
| REQ-032 | Server process | Plugin host | `src/plugins/host.ts` | `PluginHost` |
| REQ-032a | Server process | Call pipeline | `playwright/src/mcp-server.ts` | `maskHeaders` |
| REQ-034 | Server process | key-value-source | `plugins/key-value-source/vault/index.ts` | `VaultSource` |
| REQ-035 | Server process | key-value-source | `plugins/key-value-source/values/index.ts` | `ValuesSource` |
| REQ-036a | Server process | approval-plugin | `plugins/approval-plugin/approve-dialog/index.ts` | `ApproveDialog` |
| REQ-036b | Server process | approval-plugin | `plugins/approval-plugin/approve-https/index.ts` | `ApproveHttps` |
| REQ-036c | Server process | Plugin host | `src/plugins/host.ts` | `PluginHost` |
| REQ-036c | Server process | Form fill | `playwright/src/autofill.ts` | `AutoFill` |
| REQ-037 | Server process | Hosts | `src/hosts.ts` | `HostsFile` |
| REQ-038 | Server process | Form fill | `playwright/src/autofill.ts` | `AutoFill` |
| REQ-038 | Server process | Page code | `playwright/src/page-code.ts` | `fillRefs` |
| REQ-039 | Server process | page-script | `plugins/page-script/discovery/page.ts` | `recorder` |
| REQ-039 | Server process | page-script | `plugins/page-script/discovery/index.ts` | `DiscoveryRecorder` |
| REQ-039a | Server process | page-script | `plugins/page-script/discovery/index.ts` | `DiscoveryRecorder` |
| REQ-039a | Server process | page-script | `plugins/common/discovery/index.ts` | `DiscoveryFile` |
| REQ-039b | Server process | dom-classifier | `plugins/dom-classifier/discovery/index.ts` | `DiscoveryClassifier` |
| REQ-039c | Server process | dom-classifier | `plugins/dom-classifier/heuristic/index.ts` | `HeuristicClassifier` |
| REQ-039d | Server process | match-strategy | `plugins/match-strategy/propagate/index.ts` | `Propagate` |
| REQ-040 | Server process | Host policy | `src/hosts/host-policy.ts` | `SiteAccessPolicy` |
| REQ-040 | Server process | Call pipeline | `playwright/src/mcp-server.ts` | `CallPipeline` |
| REQ-041 | Server process | Call pipeline | `playwright/src/mcp-server.ts` | `CallPipeline` |
| REQ-041 | Server process | Host policy | `src/hosts/host-policy.ts` | `SiteAccessPolicy` |
| REQ-042 | Server process | Host policy | `src/hosts/host-policy.ts` | `SiteAccessPolicy` |
| REQ-042 | Server process | Hosts | `src/hosts.ts` | `HostsFile` |
| REQ-042 | Server process | MCP server | `playwright/src/mcp-server.ts` | `startServer` |
| REQ-043 | Server process | Server config | `src/paths.ts` | `configFile` |
| REQ-050 | Server process | Logger | `src/logger.ts` | `FileLogger` |
| REQ-051 | Server process | Logger | `src/logger.ts` | `redact` |
| REQ-060 | Server process | Call pipeline | `playwright/src/mcp-server.ts` | `CallPipeline` |
| REQ-060 | Server process | Lanes | `playwright/src/lanes.ts` | `Lanes` |
| REQ-061 | Server process | Call pipeline | `playwright/src/mcp-server.ts` | `CallPipeline` |
| REQ-061 | Server process | Lane session | `playwright/src/session.ts` | `LaneSession` |
| REQ-061 | Server process | Lanes | `playwright/src/lanes.ts` | `Lanes` |
| REQ-062 | Server process | Lanes | `playwright/src/lanes.ts` | `Lanes` |
| REQ-063 | Server process | Call pipeline | `playwright/src/mcp-server.ts` | `CallPipeline` |
| REQ-063 | Server process | Lanes | `playwright/src/lanes.ts` | `Lanes` |
| REQ-064 | Server process | Storage state | `playwright/src/storage-state.ts` | — |
| REQ-064 | Server process | Lanes | `playwright/src/lanes.ts` | `Lanes` |
| REQ-065 | Server process | Lanes | `playwright/src/lanes.ts` | — |
| REQ-065 | Server process | Xvfb starter | `playwright/src/xvfb.ts` | `XvfbStarter` |
| REQ-066 | Server process | Lanes | `playwright/src/lanes.ts` | `Lanes` |
| UI-02 | Server process | Call pipeline | `playwright/src/mcp-server.ts` | `CallPipeline` |
| UI-02 | Server process | Tool switches | `src/server-config.ts` | `ToolsConfig` |
| UI-03 | Server process | approval-plugin | `plugins/approval-plugin/approve-dialog/index.ts` | `ApproveDialog` |

## 2. Open issues

None.
