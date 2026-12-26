# Design — browser-automation-x-mcp

**SDD template version:** 2

## Terms

- **access:** The setting of a host in the host list: `allow` or `deny`.
- **agent:** The AI agent of the client. It calls the browser tools.
- **approval plugin:** A plugin category. An approval plugin approves or refuses the fill of the keys of one key-value-source instance.
- **browser session:** How a lane starts and saves: `normal` (with the saved logins), `fresh` (without the saved logins; new logins are saved) or `isolated` (without the saved logins; nothing is saved).
- **classified field:** A field of a page that a dom-classifier gives for the fill.
- **client:** The MCP client, e.g. Claude Code.
- **config folder:** The folder that the argument `--config-dir` gives. It holds the config files of the server and of the plugins.
- **dangerous tool:** A tool that a web page can misuse through prompt injection. It is disabled by default.
- **discovery file:** The file of the `discovery` plugins in the config folder: the forms and the login links of each host.
- **discovery recorder:** A plugin. It writes the fields that the user fills into its file, with the keys of the values.
- **dom-classifier:** A plugin category. A dom-classifier runs in the page. It finds the fields to fill, the ways to submit them and the links to the login.
- **form fill:** The fill and the submit of form fields by the server, without the agent.
- **hint:** A short text that a dom-classifier gives for a field, e.g. `password`, `username`, `email`. A hint is not a key.
- **host list:** The file `hosts.json` of the config folder: the hosts, each with its access.
- **key:** The name of a value in a key-value-source, e.g. the name of a secret.
- **key-value-source:** A plugin category. A key-value-source gives the keys that it has for a page, and the values of these keys.
- **lane:** One browser context for one agent.
- **lane profile:** The Chromium profile of one lane.
- **lane tools:** The tools `browser_lane_open`, `browser_lane_close` and `browser_lanes`.
- **launcher:** The script `run.sh` of the tool folder. It prepares the files that the server needs, then it starts the server.
- **login flow:** The pages after a login click or a submit of the server.
- **login link:** An element of a page that opens the login of the site.
- **mark:** A sign that the server sets on an element that the form fill or a call of the agent touches. A page script can read it.
- **masked value:** A value of a key-value-source whose `mask` is not `false`. The server replaces it with MASK in each result and file.
- **match-strategy:** A plugin category. A match-strategy gives the key of a field from its hint.
- **node:** An entry of a tree of hosts: a root domain or a subdomain, with its settings and its subdomains.
- **output folder:** The folder of the working folder that holds the output files of the server, e.g. snapshots and screenshots.
- **page script:** Code that runs in a page, in the browser.
- **page-script:** A plugin category. A page-script plugin has a page script in each frame of each lane, and Node code beside it.
- **plugin:** One implementation in `plugins/<category>/<plugin>/` of the tool folder.
- **plugin instance:** One entry of a plugin in `server.json`, with its config.
- **render mode:** How the browser shows its window: `HEADED` (a window), `HEADED_INVISIBLE` (on Xvfb) or `HEADLESS` (no window).
- **root domain:** The registrable domain of a host by the Public Suffix List. An IP address or a host without a registrable domain is its own root domain.
- **runtime:** The files that the server needs to run, in the tool folder: Node.js, the npm packages, Chromium, and on Linux the missing libraries, the fonts and Xvfb.
- **scrub:** The replacement of each masked value with MASK in a result or in a text file.
- **server:** The system: an MCP server for browser automation between the client and Playwright MCP.
- **storage state:** The cookies, the localStorage and the IndexedDB that the lanes of one working folder save in one file: the saved logins.
- **submit method:** How the server submits a form: a click of an element, Enter in a field, or `requestSubmit()` of the form.
- **tool folder:** The folder of the tool in the repository: `tools/browser-automation-x-mcp/`.
- **tool switch:** The setting `enabled` of a tool in `server.json`. It turns the tool on or off.
- **upstream:** Playwright MCP.
- **user:** The person who configures the server and answers its dialogs.
- **vault:** A store of secrets of the credential store of maya-creds.
- **vault file:** The file of the plugin `vault` in the config folder. It gives the vault system of each host.
- **vault system:** An entry of the vault with a name and its secrets.
- **vault tool:** The command `creds` of maya-creds.
- **working folder:** The folder in which the client starts the server.

## 1. Constraints

### 1.1 Design constraints

- **DC-01** — The MCP client starts the server as a child process. The connection is stdio.
- **DC-02** — A target host can have no display. The browser is headed also on such a host: some sites block a headless browser.

### 1.2 Constraint map

| Constraint | DESIGN items |
| --- | --- |
| C-01 | AC-01, 5.2, 9.1 |
| C-02 | 4, 9.5 |
| C-03 | 6.1 |
| C-04 | AC-01, 8 |
| C-05 | 9 |
| DC-01 | 4, 6.1 |
| DC-02 | 5.1, 9.2 |

## 2. Architecture choices

### AC-01 — The runtime is in the tool folder

- **Scenarios:** QAS-001
- **Requirements:** REQ-010, REQ-011, REQ-012, REQ-013, REQ-014, REQ-017
- **ADRs:** none

The launcher makes the full runtime in `.local_assets/` of the tool folder, as files of the user. It
downloads the pinned Node.js and checks its checksum. It installs Chromium for the pinned Playwright
version. On Linux, it finds the libraries that Chromium and Xvfb need and the host does not have. It
downloads their Ubuntu packages and unpacks them. It installs no package, except with `CI` `true`
(REQ-011 of SRS). The server gives the folders
of these libraries and of the fonts to Chromium in the process environment.

```mermaid
sequenceDiagram
    Launcher->>nodejs.org: download Node.js NODE_VERSION
    Launcher->>Runtime files: unpack Node.js after the check of the checksum
    Launcher->>Playwright CDN: download Chromium
    Launcher->>Ubuntu archive: apt-get download: missing libraries, Xvfb, fonts
    Launcher->>Runtime files: unpack the packages (dpkg-deb -x)
    Launcher->>Server process: start with --config-dir DIR
    Server process->>Chromium: launch with the library folders and the fonts of the runtime files
```

### AC-02 — The server fills the form and scrubs each output

- **Scenarios:** QAS-002
- **Requirements:** REQ-030, REQ-031d, REQ-032, REQ-032a, REQ-051
- **ADRs:** ADR-20261108-plugin_architecture

The agent gives no value. The form fill gets the values from the key-value-sources in the server
process. The plugin host keeps each value of a masked source for the time of the session. The last
steps of the call pipeline replace these values with MASK in the result and in the text files that
upstream wrote in the call. The logger gets the keys and the redacted arguments, not the values. A
page script can send values of the page: the plugin host replaces each value with its keys before
the Node code of the plugin gets the message.

```mermaid
sequenceDiagram
    MCP client->>Call pipeline: tools/call
    Call pipeline->>Form fill: page after the call
    Form fill->>Plugin host: values of the keys
    Plugin host->>key-value-source: values
    Plugin host->>Plugin host: keep the values of the masked sources
    Form fill->>MCP client of upstream: fill and submit
    Call pipeline->>Plugin host: scrub the result and the text files of the call
    Call pipeline->>Logger: tool_result without the content
    Call pipeline-->>MCP client: result with MASK
```

### AC-03 — One host list holds the access and the record

- **Scenarios:** QAS-006
- **Requirements:** REQ-037, REQ-040, REQ-041, REQ-042
- **ADRs:** ADR-20261108-plugin_architecture

Each page URL goes through the host policy: the URL of a call before the page opens, the page after
each call, and each page that loads in a lane, also by the user. The host policy gives each allowed
host to the hosts component. With RECORD_HOSTS `true`, it writes the root domain with
`"access": "allow"` into `hosts.json` of the config folder at once. An access that the file has
stays. The record and the access are in the same file and the same tree: the user changes the
`access` of a recorded host to allow or deny it.

```mermaid
sequenceDiagram
    Call pipeline->>Host policy: check the URL of the call, then the page after the call
    Chromium->>Host policy: a page of a lane loaded
    Host policy->>Hosts: access of the host
    Hosts->>Config folder: read hosts.json
    Host policy->>Hosts: record the allowed host
    Hosts->>Config folder: write the root domain with "access": "allow"
```

## 3. System context (C4 level 1)

System boundary: the tool folder `maya/tools/browser-automation-x-mcp/`. The vault tool and
the vault home are outside.

```mermaid
flowchart TD
    A[MCP client<br/><i>AI agent in Claude Code or in an Agent SDK wrapper</i>] -->|MCP, stdio| S[browser-automation-x-mcp<br/><i>this system</i>]
    U[User<br/><i>person</i>] -->|answers dialogs, MCP elicitation via the client| S
    U -->|edits config files| S
    S -->|HTTP/HTTPS, browser| W[Web sites<br/><i>external systems</i>]
    S -->|get system, get secret; CLI| V[Vault tool<br/><i>command creds of maya-creds, on PATH, outside</i>]
    S -->|POST /approve; HTTPS, pinned certificate| AS[Approval service<br/><i>e.g. approve-provider-service of the workspace</i>]
    S -->|reads, writes| K[(Config folder<br/><i>--config-dir, outside</i>)]
    S -->|download Node.js; HTTPS| N[nodejs.org]
    S -->|download Chromium; HTTPS| P[Playwright CDN]
    S -->|apt-get download; HTTP| D[Ubuntu archive]
```

- **MCP client:** its AI agent calls the browser tools. It does not know the form fill. It gets
  the page after the submit, with MASK in place of masked values.
- **User:** configures the tool, adds the credentials of a site, fills the forms that the
  discovery recorder learns, answers the dialogs of the approval plugin.
- **Web sites:** the pages that the agent opens.
- **Vault tool:** the command `creds` of the apt package maya-creds, on PATH. It gives the secrets of
  the `vault` plugin.
- **Approval service:** approves or refuses a fill for the `approve-https` plugin (REQ-036b of
  SRS). The workspace has a service that approves each request.
- **nodejs.org, Playwright CDN, Ubuntu archive:** the sources of the runtime, the browser and the
  missing Linux libraries.

## 4. Containers (C4 level 2)

```mermaid
flowchart TD
    C[MCP client] -->|MCP, stdio| F
    subgraph S[browser-automation-x-mcp]
        L[Launcher<br/><i>run.sh, playwright/src/setup/syslibs.ts</i>] -->|starts: run.sh --config-dir DIR| F[Server process<br/><i>Node.js, MCP SDK</i>]
        F -->|MCP, in memory, one for each lane| M[Playwright MCP<br/><i>in the server process</i>]
        F -->|launches one for each lane| B[Chromium<br/><i>downloaded browser, lane profile</i>]
        M -->|CDP, pipe| B
        F -->|reads, writes| ST[(Storage state<br/><i>STATE_FILE, 0600</i>)]
        F -->|appends| G[(Log<br/><i>JSON Lines</i>)]
        L -->|writes| R[(Runtime files<br/><i>.local_assets/</i>)]
    end
    F -->|CLI| V[Vault tool]
    F -->|HTTPS| AS[Approval service]
    F -->|reads, writes| K[(Config folder<br/><i>--config-dir</i>)]
```

- **Launcher:** makes and updates the runtime: Node.js, npm packages, Chromium and the missing
  Linux libraries and fonts. Then it starts the server with its arguments. stdout stays free for
  MCP.
- **Server process:** the MCP server for the client. It launches one Chromium and one Playwright
  MCP connection for each lane. It runs the call pipeline (section 5.1).
  It opens no network port.
- **Playwright MCP:** `@playwright/mcp`, unchanged, through `createConnection()` in the server
  process. It runs the browser tools in the context of a lane.
- **Chromium:** the browser of Playwright, from the tool folder. One process for each lane, with a
  persistent profile in LANES_DIR that the server writes before the start and deletes at the close
  (REQ-016, REQ-065 of SRS).
- **Storage state:** STATE_FILE: the cookies, localStorage and listed IndexedDB of all lanes and
  sessions of the workspace (REQ-064 of SRS). Mode `0600`; never in a result, a log or OUTPUT_DIR.
- **Xvfb:** the virtual display of a headed browser on Linux without a display. One for each
  server: it starts with the first lane and stops after the last lane. Unpacked into the tool
  folder.
- **Config folder:** outside the tool folder; `--config-dir` gives it (REQ-019 of SRS). It holds
  `server.json` (plugin instances, tool switches), `hosts.json` (a tree of hosts with their
  access) and the files of the plugins, e.g. the vault file and the discovery file. A missing
  `server.json` or `hosts.json` is a copy of its template in the tool folder. The server adds
  missing tools to `server.json`, and writes `hosts.json` only as REQ-042 of SRS says. The plugins
  read and write their own files.
- **Log:** two files for each server start in LOG_DIR/`<client>`/: `.log` for a person and
  `.log.json` with all fields (REQ-050 of SRS); gitignored.
- **Runtime files:** Node.js, browsers, libraries, temp files, STATE_FILE; gitignored.
- **Output files:** OUTPUT_DIR in the working folder: files with a `filename` of the agent.
  LANE_OUTPUT_DIR holds one folder for each open lane: the snapshots, long results and other files
  of the lane. The result gives the path and the size (REQ-014b, REQ-014c of SRS).

## 5. Components (C4 level 3)

### 5.1 Server process

```mermaid
flowchart TD
    subgraph F[Server process]
        SV[MCP server] --> P[Call pipeline<br/><i>playwright/src/mcp-server.ts</i>]
        P --> T[Tool switches<br/><i>src/server-config.ts</i>]
        P --> H[Host policy<br/><i>src/hosts/</i>]
        P --> AF[Form fill<br/><i>playwright/src/autofill.ts</i>]
        P --> MK[Marks<br/><i>elements of agent calls</i>]
        H --> HT[Hosts<br/><i>src/hosts.ts</i>]
        AF --> PH[Plugin host<br/><i>src/plugins/</i>]
        AF --> DC[dom-classifier<br/>discovery, heuristic]
        AF --> MS[match-strategy<br/>propagate]
        AF --> PC[Page code<br/><i>playwright/src/page-code.ts</i>]
        MK --> PC
        PC --> CL
        PH --> KV[key-value-source<br/>vault, values]
        PH --> AP[approval-plugin<br/>approve-dialog, approve-https]
        PH -.->|loads| DC
        PH -.->|loads| MS
        PH --> PS[page-script<br/>discovery]
        KV -.->|has an approval| AP
        P --> LN[Lanes<br/><i>playwright/src/lanes.ts</i>]
        LN --> PH
        LN --> CL[MCP client of upstream<br/><i>one for each lane</i>]
        LN --> SS[Storage state<br/><i>playwright/src/storage-state.ts</i>]
        P --> LG[Logger<br/><i>src/logger.ts</i>]
        LN --> XV[Xvfb starter<br/><i>playwright/src/xvfb.ts</i>]
    end
    XV -->|starts, stops| X[Xvfb]
    CL -->|MCP, in memory| M[Playwright MCP]
    LN -->|launchPersistentContext, one for each lane| B[Chromium]
    AP -->|elicitation/create, through the plugin host| SV
    KV -->|CLI| V[Vault tool]
    AP -->|HTTPS| AS[Approval service]
```

The server code is in `playwright/`. The code in `src/`, the plugins (`plugins/`) and the config
templates in `config/` are the parts that do not use Playwright. The code is TypeScript in strict
mode. Node.js runs the `.ts` files with type stripping; there is no build step.

Each component has an interface and a class that implements it. The constructors get the
dependencies. `startServer()` of `playwright/src/mcp-server.ts` is the composition root: it makes
the objects. No mutable state is at module level. The state of one lane for the call steps is a
`LaneSession` (`playwright/src/session.ts`).

- **MCP server / MCP client:** the SDK objects for the connections. The server forwards roots,
  progress and cancellation between the client and the connection of the lane.
- **Call pipeline:** the steps of one call, in this order: tool switch → lane tools, or the lane of
  the call (REQ-061 of SRS) → file name check (REQ-014a) → host check of the target URL → marks of
  the elements of the call → upstream → host check of the opened page → login link and form fill,
  with a host check of each page after a submit → one more snapshot if the snapshot is empty
  (REQ-014d) → scrub of masked values and secret headers (REQ-032, REQ-032a) → removal of the
  code sections → result files (REQ-014c) → log. Each lane has its own call state (page
  URL, fill state).
- **Marks:** before a call with a `ref`, the server marks the element of the `ref` in the page
  (REQ-031e), through the page code.
- **Lanes:** `playwright/src/lanes.ts` (section 7 of SRS). Opens and closes lanes, keeps
  MAX_LANES and MAX_TABS_PER_LANE, closes idle lanes, and starts and stops the Chromium of each
  lane and the Xvfb of the server. It writes the lane profile with
  `playwright/src/chrome-prefs.ts` (REQ-016), loads the storage state with `setStorageState()` for
  the browser session `normal`, saves it for `normal` and `fresh` (REQ-062, REQ-064),
  and adds a page script that reports the input of the user (REQ-066). It gives the context of a
  new lane to the plugin host for the page scripts, and tells the plugin host when a lane closes.
  At the start of the server, it deletes the lane profiles of servers that do not run.
- **Storage state:** `playwright/src/storage-state.ts`. Reads STATE_FILE, removes the IndexedDB of
  hosts that no node of `hosts.json` covers, merges the state of a lane into the file, and writes
  it with mode `0600` (REQ-064). The lanes save at each page load and at the close.
- **Server config:** `src/server-config.ts` reads `server.json`: the plugin instances of each
  category that are on, in the order of the array.
- **Tool switches:** `src/server-config.ts` with `tools` of `server.json` and the dangerous tools
  of Playwright MCP; adds missing tools; gives the error of a disabled tool.
- **Hosts:** `src/hosts.ts` reads `hosts.json` as a tree: root domains with `subdomains`
  (REQ-037 of SRS). It checks the tree at each load. It gives the chain of nodes of a host and the
  access of a host (a deny in the chain wins, else the nearest node, else `defaultAccess`). It
  writes the opened hosts (REQ-042). The root domain comes from the Public Suffix List (`tldts`).
- **Host policy:** `src/hosts/host-policy.ts` checks the access of the hosts.
- **Form fill:** `playwright/src/autofill.ts`. It gets the dom-classifiers and the match-strategies
  from the plugin host at the start of the server. It asks each dom-classifier for its page code and
  for its input for the page, and runs them in each frame through the page code. It asks the
  match-strategies for the keys of the fields, in their order: each match-strategy gets only the
  fields without a key (REQ-031c). It gets the keys of the page and the values of the keys from the
  plugin host, fills the fields, and runs the submit method of the dom-classifier (REQ-030, REQ-038
  of SRS). It waits FLOW_WAIT for a field in a login flow, else until the page settles (SETTLE_QUIET, at
  most PEEK_WAIT) one time for each URL. It does not run after the read-only tools of REQ-030. It
  keeps the loop guard of the lane. Before the fill, it clicks a visible login link of a dom-classifier, one time
  for each lane and host, if a key-value-source has keys for the page (REQ-030a). After the fill,
  it opens again the URL of the click. It marks the elements that it touches (REQ-031e). A blocked
  page after a submit stops the fill (REQ-030). It has no code that finds fields.
- **Page code:** `playwright/src/page-code.ts`: the classification, the fill, the submit and the
  marks. Its functions run in the page of a lane through `browser_run_code_unsafe` of upstream. The
  tool switch of the agent does not apply to these calls. Their results never go to the agent. The
  classification merges the results of the dom-classifiers of all frames (REQ-031b): a field that
  two dom-classifiers give belongs to the first one in their order, and a field, a click target or a
  login link that is not visible is dropped. It keeps a reference of each classified element in the
  page; the server gets no element object.
- **Plugin host:** `src/plugins/`. It has the interface of each plugin category and the types of
  its data. It loads the instances of `server.json` that are on from `plugins/<category>/<plugin>/`,
  and gives each one its config and a logger (REQ-031). It holds the lists of the key-value-sources,
  the dom-classifiers, the match-strategies and the page scripts, in the order of `server.json`.
  For a key-value-source with `approval`, it attaches the approval plugin. It gives the keys of a
  page, and the values of the keys of one fill, with one approval for each approval plugin
  (REQ-031a, REQ-036c). The approval plugin gets the MCP elicitation of the client with the request.
  It gives the keys of a value (REQ-031d). It keeps the values of masked instances, and scrubs them
  from the results and from the text files that upstream wrote in the call (REQ-032). The page
  scripts are in `playwright/src/page-scripts.ts`: it injects them into each frame of a lane, keeps
  the channel to their Node code (binding `__baxPage`), and replaces each value of a message with
  its keys from the key-value-sources (REQ-031d). It never gives a server object or a Playwright
  object to a plugin.
- **Plugins:** `plugins/<category>/<plugin>/`. Shared plugin code is in `plugins/common/<plugin>/`.
  - key-value-source: `vault` (REQ-034) takes the vault system from its own file; `values`
    (REQ-035).
  - approval-plugin: `approve-dialog` (REQ-036a) and `approve-https` (REQ-036b).
  - dom-classifier: `discovery` (REQ-039b) reads the discovery file; `heuristic` (REQ-039c) finds
    fields and submit methods from the attributes and the forms of the page.
  - match-strategy: `propagate` (REQ-039d) uses the hint of a field as its key.
  - page-script: `discovery` (REQ-039, REQ-039a) records the actions of the user and writes the
    discovery file.
  - `plugins/common/discovery/`: the format of the discovery file, for both `discovery` plugins.
- **Xvfb starter:** `playwright/src/xvfb.ts`. `renderMode()` of `playwright/src/config.ts`
  resolves `RENDER_MODE` (REQ-015 of SRS). For `HEADED_INVISIBLE`, the lanes start Xvfb through
  `setpriv --pdeathsig KILL` before Chromium, record it in XVFB_DIR and give its `DISPLAY` to
  Chromium. At each start, the server kills the Xvfb of servers that do not run (REQ-018).
- **Entry point:** `playwright/src/server.ts` takes only `--config-dir`. It sets the browsers
  path, the cache folder, the temp folder and the libraries in the process environment before it
  loads Playwright: Playwright reads them once.
- **Logger:** `src/logger.ts`. It keeps the events in a buffer until `initialize` gives the client
  name, then writes `.log.json` and the short lines of `.log`. It redacts the secret arguments.

#### Known limits

- A site that keeps the same link text after the login needs an other sign for the login link
  (REQ-030a). Not supported.
- The page scripts run in the main world of the page. The scripts of the site can see the marks
  and the page APIs of the server.
- Two lanes of the same agent are possible. The server cannot see which agent makes a call.

### 5.2 Launcher

- **`run.sh`:** steps 1–4: Node.js (checksum), npm packages (when
  `package-lock.json` changes), Chromium (for each Playwright version), Linux libraries.
- **`playwright/src/setup/syslibs.ts`:** `ldd` → soname → package (Debian rule and an exception table) →
  `apt-get download` → `dpkg-deb -x`, in rounds; private apt lists if the system has none; fonts;
  Xvfb with the patched path of `xkbcomp` (REQ-017 of SRS).

## 6. Interfaces

### 6.1 Container interfaces

| Container | Operation | Description |
| --- | --- | --- |
| Server process | MCP `initialize` | Gives SERVER_NAME, the tools capability with `listChanged` and the instructions of REQ-005. |
| Server process | MCP `tools/list` | Flow: KF-06. The lane tools (REQ-060 of SRS), and the tools of upstream with the required parameter `lane`, without the name Playwright; notes for disabled tools. |
| Server process | MCP `tools/call` | The call pipeline (5.1). Error results: UI-02 of SRS. Flows: KF-02, KF-03, KF-05, KF-06, KF-07. |
| Server process | MCP `notifications/tools/list_changed` (to the client) | After a change of the tool switches in `server.json` (REQ-002 of SRS). |
| Server process | MCP `elicitation/create` (to the client) | The dialog of the approval plugin `approve-dialog` (UI-03). |
| Server process | arguments | `--config-dir DIR` (necessary; REQ-019 of SRS). Each other argument stops the server (REQ-004). |
| Server process | environment | `RENDER_MODE` (REQ-015 of SRS); `BROWSER_AUTOMATION_X_MCP_LOG_DIR`, `_LOG_LEVEL`, `_LOG_SECRETS`, `_STORAGE_STATE`; `BROWSER_AUTOMATION_X_MCP_VAULT_TOOL` (tests: a test double of the vault tool); `BROWSER_AUTOMATION_X_MCP_APPROVAL_TIMEOUT` (tests: a shorter APPROVAL_TIMEOUT for `approve-https`). The server ignores each `PLAYWRIGHT_MCP_*` variable. |
| Playwright MCP (used) | `createConnection(config, contextGetter)` | One connection for each lane, with the context of the lane. |
| Playwright MCP (used) | `browser_run_code_unsafe`, `browser_snapshot` | Page code of the form fill and of the dom-classifiers; the snapshot after the submit. |
| Playwright (used) | `addInitScript`, `exposeBinding` of the lane context | The page scripts of the plugins and their channel. |
| Launcher | `run.sh [install|test|args]` | Makes the runtime; `install` stops after it; `test` runs the tests. |
| Launcher | environment | `PLAYWRIGHT_BROWSERS_PATH` (REQ-014 of SRS); `CI` (REQ-011 of SRS); `BROWSER_AUTOMATION_X_MCP_FORCE_FONTS` and `BROWSER_AUTOMATION_X_MCP_PRIVATE_APT` (tests: `1` acts as a host without fonts, or without apt package lists). |
| Vault tool (used) | `creds --vault NAME get-system SYSTEM` / `get-secret SYSTEM KEY` | `get-system`: the secret names of one system in the line `  secrets: <name>, <name>` (`-`: no secret). `get-secret`: one secret on stdout. |
| Approval service (used) | `POST <address>/approve` `{ host, keys, client }` → `{ approved }` | TLS with a pinned SHA-256 fingerprint, no authentication (REQ-036b of SRS). |

### 6.2 Component interfaces

| Component | Interface | Used by |
| --- | --- | --- |
| Call pipeline | Runs one tool call of the client through the steps of 5.1 | MCP server |
| Lanes | Opens, closes and lists lanes; gives the lane of a call | Call pipeline |
| Storage state | Loads, filters, merges and writes the storage state | Lanes |
| Host policy | Checks a URL; records an opened host | Call pipeline |
| Hosts | Reads the tree of `hosts.json`; gives the chain and the access of a host; writes an opened host | Host policy, storage state |
| Tool switches | Says if a tool is on; gives the error of a disabled tool; adds missing tools | Call pipeline |
| Server config | Gives the plugin instances of each category | Plugin host |
| Form fill | Fills and submits the classified fields of the page of a lane | Call pipeline |
| Marks | Marks the element of a call with a `ref` | Call pipeline |
| Page code | Runs the classification, the fill, the submit and the marks in the page of a lane through upstream; merges the results of the dom-classifiers | Form fill, marks |
| Lane session | Holds the state of one lane for the call steps: page URL, fill state, notes | Call pipeline, form fill |
| Plugin host | Loads the plugins and holds the instances of each category; gives the keys of a page, the values of keys with their approvals, and the keys of a value; runs the page scripts and their channel; scrubs masked values | Form fill, lanes, call pipeline |
| key-value-source | Gives the keys of a page, the values of keys, and the keys of a value | Plugin host |
| approval-plugin | Approves the fill of the keys of one instance on a host | Plugin host |
| dom-classifier | Gives the fields, the submit methods and the login links of a frame | Form fill |
| match-strategy | Gives the key of a field | Form fill |
| page-script | Runs a script in each frame, with Node code beside it | Plugin host |
| Logger | Writes the events of the server and of the plugins | All |

## 7. Key flows

### KF-01 — Two agents in parallel

- **Story, requirements or operations:** S-05

```mermaid
sequenceDiagram
    MCP client->>Server process: agent A: browser_lane_open
    Server process->>Storage state: read the state of STATE_FILE
    Server process->>Chromium: launch the Chromium of the lane
    Server process-->>MCP client: Lane: lane-3f9a
    MCP client->>Server process: agent B: browser_lane_open
    Server process-->>MCP client: Lane: lane-07c1
    par
        MCP client->>Server process: agent A: browser_navigate lane=lane-3f9a
        Server process->>Playwright MCP: browser_navigate (connection of lane-3f9a)
    and
        MCP client->>Server process: agent B: browser_navigate lane=lane-07c1
        Server process->>Playwright MCP: browser_navigate (connection of lane-07c1)
    end
    MCP client->>Server process: agent A: browser_lane_close lane=lane-3f9a
    Server process->>Storage state: merge the state of the lane into STATE_FILE
    Server process->>Chromium: stop the Chromium of the lane
    MCP client->>Server process: agent B: browser_lane_close lane=lane-07c1
    Server process->>Storage state: merge the state of the lane into STATE_FILE
    Server process->>Server process: stop its Chromium, stop Xvfb (last lane)
```

### KF-02 — Form fill of a login page

- **Story, requirements or operations:** S-03

```mermaid
sequenceDiagram
    MCP client->>Server process: tools/call browser_navigate login.example/u/login
    Server process->>Playwright MCP: browser_navigate
    Playwright MCP->>Chromium: open the page (CDP)
    Chromium->>Web sites: request of the page
    Playwright MCP-->>Server process: result, Page URL: login.example/u/login
    Server process->>Server process: host check
    Server process->>Playwright MCP: browser_run_code_unsafe: run the dom-classifiers, wait for a field (PEEK_WAIT)
    Playwright MCP-->>Server process: fields with hints, submit methods
    Server process->>match-strategy: keys of the fields
    Server process->>key-value-source: value of "password" on login.example
    key-value-source->>Vault tool: get-secret "System" password
    Vault tool-->>key-value-source: secret
    Server process->>Playwright MCP: browser_run_code_unsafe: fill, submit method, wait (SUBMIT_WAIT)
    Server process->>Playwright MCP: browser_snapshot
    Playwright MCP-->>Server process: page after the submit (may show a value)
    Server process->>Server process: host check, scrub: value → ***, remove code sections
    Server process-->>MCP client: page after the submit
```

### KF-03 — A redirect to a denied host

- **Story, requirements or operations:** REQ-040, REQ-041

```mermaid
sequenceDiagram
    MCP client->>Server process: tools/call browser_navigate allowed.example/redirect
    Server process->>Config folder: read hosts.json
    Server process->>Server process: check allowed.example: allowed
    Server process->>Playwright MCP: browser_navigate
    Playwright MCP-->>Server process: result, Page URL: denied.example/x
    Server process->>Server process: check denied.example: "access": "deny"
    Server process->>Playwright MCP: browser_navigate about:blank
    Server process-->>MCP client: error: page closed, reason
```

### KF-04 — Discovery of a login form

- **Story, requirements or operations:** S-04

The vault file has a system for login.example.

```mermaid
sequenceDiagram
    User->>Chromium: fills username, password, clicks Sign in
    Chromium->>Plugin host: message of the page script discovery: press #signin, values of the user fields
    Plugin host->>key-value-source: keys of each value
    key-value-source->>Vault tool: get-system, get-secret for each secret
    key-value-source-->>Plugin host: username, password
    Plugin host->>Plugin host: discard the values
    Plugin host->>page-script: message: press #signin, keys username, password
    page-script->>Config folder: discovery file: fields: { "#user": "username", "#pass": "password" }, submit: ["#signin"]
```

### KF-05 — Approval of a fill

- **Story, requirements or operations:** REQ-036b, REQ-036c

```mermaid
sequenceDiagram
    MCP client->>Server process: tools/call browser_navigate login.example/u/login
    Server process->>Server process: classified fields and keys: #user = username, #pass = password
    Server process->>approval-plugin: approve({ host, keys: [username, password], client })
    approval-plugin->>Approval service: POST /approve (pinned certificate)
    Approval service-->>approval-plugin: { approved: true }
    Server process->>key-value-source: values of username, password
    Server process->>Playwright MCP: browser_run_code_unsafe: fill, submit
    Server process-->>MCP client: page after the submit
```

### KF-06 — A tool call of the agent

- **Story, requirements or operations:** S-01

```mermaid
sequenceDiagram
    MCP client->>Server process: tools/list
    Server process-->>MCP client: the lane tools, and the tools of upstream with the parameter lane
    MCP client->>Server process: tools/call browser_click lane=lane-3f9a
    Server process->>Log: tool_call
    Server process->>Playwright MCP: browser_click (connection of lane-3f9a)
    Playwright MCP->>Chromium: click (CDP)
    Chromium->>Web sites: requests of the page
    Playwright MCP-->>Server process: result
    Server process->>Server process: host check, masks, result files
    Server process->>Log: tool_result
    Server process-->>MCP client: result
```

### KF-07 — Call of a disabled tool

- **Story, requirements or operations:** S-02

```mermaid
sequenceDiagram
    User->>Config folder: sets "enabled": false for a tool in server.json
    Server process->>Config folder: read the tool switches, each TOOL_SWITCH_CHECK
    Server process->>MCP client: notifications/tools/list_changed
    MCP client->>Server process: tools/call of the disabled tool
    Server process-->>MCP client: error result with the reason
```

## 8. Data model

| File | Committed | Format | Written by |
| --- | --- | --- | --- |
| `<config>/server.json` | yes | `plugins`: `{ <category>: [<instance>] }` for `key-value-source`, `dom-classifier`, `match-strategy`, `page-script`; instance: `{ name, plugin, description, enabled, config }`; a key-value-source also has `mask` and optional `approval: { plugin, enabled, config }`; `tools`: `{ <tool>: { enabled } }`, sorted; `recordHosts` (RECORD_HOSTS) | user; server adds missing tools |
| `<config>/hosts.json` | yes | `defaultAccess`; `hosts`: `{ <root domain>: <node> }`; node: `{ access, subdomains: { <host>: <node> } }` (REQ-037, REQ-040 of SRS) | user; server (REQ-042) |
| `<config>/<vault file>` | yes | `hosts`: the tree of `hosts.json`; node: `{ system, subdomains }` (REQ-034) | user |
| `<config>/<discovery file>` | yes | `hosts`: the tree of `hosts.json`; node: `{ forms: [{ fields: { <css>: <key> }, submit: [<matcher> or "enter"] }], login: [<matcher>], subdomains }`; matcher: `<css>` or `{ css, text }` (REQ-039a, REQ-039b) | user; page-script `discovery` |
| `config/server.template.json`, `config/hosts.template.json` | yes | the first content of each file above | user; server copies a template to a missing file |
| `LOG_DIR/<client>/<mm-dd_hhmmss_pid>.log.json` | no | JSON Lines: `ts`, `level`, `session`, `event`, fields of the event | server |
| `LOG_DIR/<client>/<mm-dd_hhmmss_pid>.log` | no | `HH:MM:SS <event> <url> <key>=<value> ...`, a maximum of LOG_LINE_MAX characters | server |
| STATE_FILE | no | Playwright storage state (JSON): `cookies`, `origins` with `localStorage` and `indexedDB`; mode `0600` | server |
| LANES_DIR | no | `<pid>-<lane id>/`: the Chromium profile of an open lane, with `Default/Preferences` | server, Chromium |
| `.local_assets/` | no | runtime, browsers, `syslibs/<platform>/root` (also Xvfb), `xvfb/<display>.json` (PID and start time of the server and Xvfb), tmp, STATE_FILE, LANES_DIR | launcher, Playwright, server |
| OUTPUT_DIR | no | the only folder for a `filename` of the agent (REQ-014a); LANE_OUTPUT_DIR is in it | Playwright; server scrubs and masks |
| LANE_OUTPUT_DIR | no | `<pid>-<lane id>/`: snapshots, long results, screenshots, console logs, network files of an open lane (REQ-014b, REQ-014c) | Playwright, server; server scrubs and masks |
| `.local_assets/tmp/` of the first folder with `.git` above the tool (e.g. `maya/`) | no | temp files of Chromium when the tool folder cannot hold its socket; then the temp folder of the OS | Playwright |

Hosts: a host key is a root domain; a `subdomains` key is a full host name under its node. A node
covers its host and each subdomain of it. `access` goes down the tree. No case. A URL without a
host passes. The plugin files use the same tree.

Plugin APIs (`src/plugins/`, reviewed in section H of ADR-20261108-plugin_architecture). A plugin
gets only JSON data, its `PluginContext` (`name`, `config`, `configDir`, `logger`) and, for an
approval plugin, a `Dialog` in each call. `PageInfo` is `{ url, host, hosts }`; `hosts` is the
host, then its parents, to the root domain.

| Category | File | Operations |
| --- | --- | --- |
| all | `plugin.ts` | `PluginContext`, `PageInfo`, `PluginLogger`; optional `dispose()` |
| key-value-source | `key-value-source.ts` | `keys(page)` → keys; `values(keys, page)` → `{ key: value }`; `keysOf(value, page)` → all keys; `SourceError` |
| approval-plugin | `approval-plugin.ts` | `approve({ host, keys, client }, dialog)` → boolean; `Dialog.ask(message, form, timeout)` |
| dom-classifier | `dom-classifier.ts` | `pageScript()` → source of a `ClassifyFunction<I>`; `pageInput(page)` → `I` or undefined. The page code gives `{ fields: [{ element, hint }], submits: [click, enter or requestSubmit, with the served elements], logins: [element] }` |
| match-strategy | `match-strategy.ts` | `match(fields: [{ ref, hint }], keys, page)` → `[{ ref, key }]` |
| page-script | `page-script.ts` | `pageScript()` → source of a `PageScriptFunction<M>`; `onMessage({ lane, data, identified: [{ id, keys }] }, page)`; `laneClosed(lane)`. The page code gets `PageApi<M>`: `send(data, values: [{ id, value }])`, `touchedByServer(element)` |

`<config>` is the config folder that `--config-dir` gives.

## 9. Deployment

The server runs as a child process of the MCP client on the computer of the user: Linux or macOS,
x64 or arm64. Each session of a client has its own server.

### 9.1 Runtime and start

```bash
./run.sh install                  # make the runtime and install the browser, then stop
./run.sh --config-dir <DIR>       # start the server on stdio
./run.sh test [phase...]          # run all test phases, or the given phases
```

- Run `install` one time before you add the server to a client. The first install downloads
  approximately 350 MB. A client can stop a server that does not start in time.
- The launcher writes its messages to stderr. stdout is the MCP channel.
- To find the missing Linux libraries again, delete `.local_assets/syslibs/`.
- A library without a package stops the launcher with its name. Add the library to `EXCEPTIONS` in
  `playwright/src/setup/syslibs.ts`.

### 9.2 Client setup

Give the server the name SERVER_NAME. The command is `<tool folder>/run.sh` with the arguments
`--config-dir <DIR>`.

- **Runtime:** `<tool folder>/run.sh install` makes the runtime before the first start.
- **Config folder:** the person or the agent that sets up the client selects `<DIR>`: a folder of the
  repository, outside the tool folder. The server copies a template to each config file that is missing.
- **Machine with no person at the screen:** on a server or in a container, give `RENDER_MODE` `HEADLESS` in
  `env` of the entry (REQ-015 of SRS).

- **Project file `.mcp.json`:** the root `.mcp.json` of the repository has the server, with `"type":
  "stdio"`, the command, the arguments and optionally `RENDER_MODE` in `env`.
  `enabledMcpjsonServers` in the root `.claude/settings.json` approves it. Else Claude Code asks
  at the first start.
- **Kilo:** `.kilo/kilo.jsonc` has the same entry. Kilo keeps a server that runs: reload the VSCode
  window after a change.
- **Claude Code CLI, user scope:** `claude mcp add --scope user browser-automation-x-mcp --
  <tool folder>/run.sh --config-dir <DIR>`. `claude mcp list` and `/mcp` show the state.
- **VSCode extension and desktop app:** they use the configuration of the Claude Code CLI on the
  same computer. If VSCode runs in WSL, run `claude mcp add` in the WSL terminal.
- **Agent SDK:** give the server in the MCP servers of the options. Allow
  `mcp__browser-automation-x-mcp__*`. Disallow `mcp__playwright` and
  `mcp__plugin_playwright_playwright`.
- **Cowork:** add the server to `claude_desktop_config.json`, then start the app again. Not
  verified.
- To block another Playwright MCP, add these entries to `permissions.deny` of
  `.claude/settings.json`: `mcp__playwright`, `mcp__plugin_playwright_playwright`,
  `Bash(npx @playwright/mcp:*)`, `Bash(npx playwright:*)`.

To check the setup, ask the agent to open `https://example.com` and give the title. The log must
then have a `client_ready` event and a `tool_call` event for `browser_navigate`.

| Symptom | Correction |
| --- | --- |
| The server does not start at the first start | Run `run.sh install` first. |
| `error while loading shared libraries` in the log | Add the library to `EXCEPTIONS` (section 9.1). |
| `unknown argument` | Remove each argument except `--config-dir` (REQ-004 of SRS). |
| No window opens | Set `RENDER_MODE=HEADED` (REQ-015 of SRS). On WSLg the window can open behind the editor. |

### 9.3 Deny rules

The deny rules of the agent tools close the tool folder, the config folder and `.mcp.json` to the
agents.

- Put them into `permissions.deny` of the root `.claude/settings.json`, and into the matching
  settings of the other agent tools, e.g. `.kilo/kilo.jsonc`.
- Keep OUTPUT_DIR open: the agents read the snapshots and the screenshots there.
- Keep each link to the tool folder out of the files that the agents read.
- For a change of the tool or of the config by an agent, remove the rules for the session. Then put
  them back.

#### Known limits

- A deny rule does not stop each shell command. An agent with a shell can still read the tool
  folder.

### 9.4 Configuration

The config folder is a folder of the repository that uses the tool. Section 8 gives the files. To learn the forms of a site
with the recorder:

1. Map the root domain of the site to its vault system in the vault file. Do this before the
   submit: without it, the vault has no keys for the site.
2. Turn on the page-script `discovery` in `server.json`.
3. Do each step of the login in the browser of a lane.
4. Turn off the recorder.

- Use a login link with a text that shows only before the login (REQ-030a of SRS).
- Read the latest log with `tail -f "$(ls -t .local_assets/logs/*/*.log | head -1)"`.

### 9.5 Dependencies

| Dependency | Container | Use |
| --- | --- | --- |
| Node.js NODE_VERSION (downloaded) | Launcher, server | Runtime |
| `@playwright/mcp` 0.0.83 (with its `playwright-core`) | Server process | Browser tools; Chromium launch |
| `@modelcontextprotocol/sdk` 1.32.2 | Server process | MCP server and client |
| `tldts` 7.4.18 | Server process | Root domain of a host (Public Suffix List) |
| `typescript`, `@types/node`, `eslint`, `typescript-eslint` (dev, pinned) | Tests | Type check and lint |
| `c8` (dev, pinned) | Tests | Line coverage of the tests |
| Chromium (downloaded) | Chromium | Browser |
| `ldd`, `apt-get`, `apt-cache`, `dpkg-deb` (Ubuntu base) | Launcher | Missing libraries, no root |
| `curl`, `tar`, `sha256sum` / `shasum` | Launcher | Download of Node.js |
| Command `creds` of the apt package maya-creds (on PATH) | Plugin `vault` | Secrets |
| Approval service, e.g. the project `approve-provider-service` of the workspace | Plugin `approve-https` | Approvals |

### 9.6 Test phases

`run.sh test` runs all phases. `run.sh test <phase>` runs one phase. A failure does not stop the
run. A passed test gives a short summary. A failed test gives its full output. Only this command
installs the dev packages.

The run measures the line coverage of `src/`, `playwright/src/` and `plugins/`, in the phases after the
static analysis. The report is in `.local_assets/coverage/`: `index.html` and `coverage-summary.json`. The
measurement does not see the page code: the code that runs in the browser.

| Phase | Folder |
| --- | --- |
| Static analysis: `tsc --noEmit`, lint | `tests/static/` |
| Unit | `tests/unit/` |
| Functional | `tests/functional/` |
| Online and QAS | `tests/online/` |

### 9.7 Update of Playwright MCP

1. Change the version of `@playwright/mcp` in `package.json`.
2. Run `npm install` in the tool folder with the Node.js of `.local_assets/runtime/`. This updates
   `package-lock.json`.
3. Run `./run.sh test`. The launcher installs the new Chromium.

## 10. Open issues

- **DESIGN-OI-01** — [#8](https://github.com/npstash/maya-agent-kit/issues/8): A pop-up (MCP elicitation) for hosts that `hosts.json` does not allow.
- **DESIGN-OI-02** — [#9](https://github.com/npstash/maya-agent-kit/issues/9): The approval service approves each request. A service with real decisions (e.g. a confirmation
  on a phone) is open.
- **DESIGN-OI-03** — [#10](https://github.com/npstash/maya-agent-kit/issues/10): A value of the user can match a wrong key, e.g. a username that is also an email.
- **DESIGN-OI-04** — [#12](https://github.com/npstash/maya-agent-kit/issues/12): CJK fonts (`fonts-noto-cjk`, 58 MB) for screenshots of Chinese, Japanese and Korean text.
- **DESIGN-OI-05** — [#13](https://github.com/npstash/maya-agent-kit/issues/13): `libgssapi-krb5-2` for Kerberos sign-on on hosts without it (lazy-loaded by Chromium).
- **DESIGN-OI-06** — [#14](https://github.com/npstash/maya-agent-kit/issues/14): In `claude -p` (no UI), Claude Code cancels each dialog of the approval plugin `approve-dialog`.
  The server does not fill the form.
- **DESIGN-OI-07** — [#15](https://github.com/npstash/maya-agent-kit/issues/15): `browser_evaluate` can read a value that stays in a field after a failed submit.
- **DESIGN-OI-09** — The bubble tests of REQ-016 ran on Xvfb: the password and address bubbles on `http://127.0.0.1`,
  the translate bubble on amazon.pl. They are manual tests.
- **DESIGN-OI-11** — [#16](https://github.com/npstash/maya-agent-kit/issues/16): A dom-classifier with an agent, which gives richer hints, is not made.
- **DESIGN-OI-12** — [#17](https://github.com/npstash/maya-agent-kit/issues/17): The fill scope without the discovery file: the `heuristic` classifier with `"fields": true` cannot
  tell a login from a form that asks for the password to confirm an action (e.g. a deletion). It
  fills and submits such a form on a host of the vault file.
- **DESIGN-OI-13** — [#18](https://github.com/npstash/maya-agent-kit/issues/18): Each call that can change the page costs one classification (about 0.5 s with the
  `browser_run_code_unsafe` round trip of upstream), also on a page without fields.
- **DESIGN-OI-14** — [#19](https://github.com/npstash/maya-agent-kit/issues/19): A dom-classifier with Fathom is not made. Firefox uses Fathom in production only for new-password,
  sign-up and credit card fields; its login ruleset is a proof of concept.
- **DESIGN-OI-15** — [#20](https://github.com/npstash/maya-agent-kit/issues/20): An element that `browser_evaluate` changes has no mark: the discovery recorder records it as an
  element of the user.

## 11. Default values

See [SRS.md](SRS.md#default-values).
