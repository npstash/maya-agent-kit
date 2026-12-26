# Software Test Plan (STP) — browser-automation-x-mcp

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
- **fake vault tool:** The test double of the vault tool.
- **form fill:** The fill and the submit of form fields by the server, without the agent.
- **hint:** A short text that a dom-classifier gives for a field, e.g. `password`, `username`, `email`. A hint is not a key.
- **host list:** The file `hosts.json` of the config folder: the hosts, each with its access.
- **key:** The name of a value in a key-value-source, e.g. the name of a secret.
- **key-value-source:** A plugin category. A key-value-source gives the keys that it has for a page, and the values of these keys.
- **lane:** One browser context for one agent.
- **lane tools:** The tools `browser_lane_open`, `browser_lane_close` and `browser_lanes`.
- **launcher:** The script `run.sh` of the tool folder. It prepares the files that the server needs, then it starts the server.
- **local site:** The test double of the web sites: an HTTP server of the tests on `127.0.0.1`.
- **login flow:** The pages after a login click or a submit of the server.
- **login link:** An element of a page that opens the login of the site.
- **mark:** A sign that the server sets on an element that the form fill or a call of the agent touches. A page script can read it.
- **masked value:** A value of a key-value-source whose `mask` is not `false`. The server replaces it with MASK in each result and file.
- **match-strategy:** A plugin category. A match-strategy gives the key of a field from its hint.
- **node:** An entry of a tree of hosts: a root domain or a subdomain, with its settings and its subdomains.
- **output folder:** The folder of the working folder that holds the output files of the server, e.g. snapshots and screenshots.
- **page script:** Code that runs in a page, in the browser.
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

## Test environment

The tests use the test runner of Node.js. A test name has the form `<file>::<group> / <test>`, or
`<file>::<test>` without a group.

### Test doubles and fakes

| Test double | Stands for | Used by |
| --- | --- | --- |
| Fake vault tool: `tests/fixtures/fake-vault/` | The vault tool. It gives the output of `get-system` and `get-secret` of the command `creds`, from the systems of `vault.json` in its folder. The variable `BROWSER_AUTOMATION_X_MCP_VAULT_TOOL` gives it to the plugin `vault`. With `FAKE_VAULT_LOG`, it writes the arguments of each call into a file. | Unit tests, functional tests |
| Stub key-value-source, stub approval plugin | A key-value-source with fixed values, and an approval plugin with a fixed answer. | Unit tests of the plugin host |
| Fake lane | A lane without a Chromium. A context with fixed answers stands for the browser context, and a process stands for the Chromium of the lane. | Unit tests of the lanes |
| Local HTTPS service | The approval service. It has a new certificate that `openssl` makes for the test. | Unit tests of `approve-https` |
| Local site | The web sites. An HTTP server on `127.0.0.1` with a free port gives the pages of `tests/fixtures/pages/`. It keeps the form data of each submit, so that a test reads the real values. It also gives a redirect, a page with a link, and the login page again after a submit. The name `localhost` reaches the same server as an other host. | Functional tests |
| Test client | The client and the user. It starts the server as the client does, opens a lane at the first call and gives the lane in each call. It can answer the dialogs of the server. | Functional tests, online tests |

The functional tests and the online tests run the real Playwright MCP and the real Chromium of the tool folder.

### Conditions of the tests

The tests have no marks. A test does not run when its condition does not apply:

| Tests | Condition |
| --- | --- |
| The Xvfb tests of the functional phase | Linux, and Xvfb in the tool folder (`run.sh install`) |
| The tests of `approve-https` with the local HTTPS service | The command `openssl` |
| The vault tool contract | The command `creds` of maya-creds on PATH |
| The online tests | The public site of the test is reachable, and `BROWSER_AUTOMATION_X_MCP_OFFLINE` is not `1` |
| `tmpDirForChromium / gives the tool folder first if it can hold the socket` | The path of the tool folder is short enough for the socket of Chromium |

### Test data

| Data | Source | Licence |
| --- | --- | --- |
| The pages of `tests/fixtures/pages/` | Written for the tests of this tool | The licence of the repository |
| The systems and secrets of `tests/fixtures/fake-vault/vault.json` | Written for the tests of this tool; no real secret | The licence of the repository |
| The pages of example.com, httpbin.org and wikipedia.org | Read from the public sites during the online tests; no copy in the repository | Not applicable |
| The certificate of the local HTTPS service | Made by `openssl` during the test, in `.local_assets/` | Not applicable |

### Isolation

- The tests write only into `.local_assets/` of the tool folder.
- Each functional test group starts its own server process, with a new config folder in
  `.local_assets/test-config/`, an own log folder in `.local_assets/test-logs/` and an own
  storage-state file in `.local_assets/test-state/`. The config of the repository stays unchanged.
- The browser of the functional tests is headless (`RENDER_MODE` `HEADLESS`), except in the Xvfb tests.
- The unit tests and the functional tests use only the local site and the local HTTPS service on
  `127.0.0.1`. Only the online tests use the internet.
- No test reads a real vault. The vault tool contract runs only the help of the command `creds`.
- The test files run one after the other.

### Run

`./run.sh test` runs all phases: static, unit, functional and online. `./run.sh test <phase>...` runs the given
phases. The run writes the line coverage report into `.local_assets/coverage/`. The Node.js of the tool folder also runs
a test file directly: `node --test <file>`.

## 1. Unit tests

| Test | Description | Verifies |
| --- | --- | --- |
| `tests/unit/policy.test.ts::hosts / a site covers its host and its subdomains` | Compares sites and hosts. Expects that a site covers its host and each subdomain, without case and with a final dot. Expects that a site does not cover a similar host or its parent. | Hosts, REQ-037 |
| `tests/unit/policy.test.ts::hosts / gives no host for pages without one` | Reads the host of URLs. Expects the host without the port and the case. Expects no host for `about:blank`, a `data:` URL, a `chrome:` URL and a text that is not a URL. | Host policy, REQ-040 |
| `tests/unit/policy.test.ts::hosts.json: access / a deny above wins over an allow below; else the nearest node; else defaultAccess` | Reads a tree with denied and allowed nodes and `defaultAccess` `deny`. Expects a refusal with the reason and the site for a host below a deny, also when its own node allows it. Expects the access of the nearest node, and `defaultAccess` for a host without a node with `access`. | Hosts, REQ-037, REQ-040 |
| `tests/unit/policy.test.ts::hosts.json: access / the root domain of a host: the Public Suffix List, also private suffixes; an IP or localhost stays` | Gives hosts with public and private suffixes, an IP address and `localhost`. Expects the registrable domain, and the IP address and `localhost` unchanged. | Hosts, REQ-037 |
| `tests/unit/policy.test.ts::hosts.json: access / a host key must be a root domain; a subdomain key must be under its parent; a node has only access and subdomains` | Loads files with a subdomain as a host key, a wrong subdomain key, a node with an old key, and the old key `sites`. Expects an error with a correction for each. | Hosts, REQ-037 |
| `tests/unit/policy.test.ts::hosts.json: access / a missing file allows each host; a wrong defaultAccess is an error` | Reads a missing file. Expects that each host is allowed. Loads a file with an unknown `defaultAccess`. Expects an error. | Hosts, REQ-040 |
| `tests/unit/policy.test.ts::hosts.json: access / the host policy checks the access; onOpened gets only the allowed hosts` | Checks a denied URL, an allowed URL and `about:blank`. Expects the reason of the deny, and access for the others. Reports two opened hosts. Expects that only the allowed host reaches the record function. | Host policy, REQ-040, REQ-042 |
| `tests/unit/policy.test.ts::hosts.json: access / record: the root domain of an allowed host gets "access": "allow"; an access of the file stays` | Records a new host two times and a denied host one time. Expects one new root domain with `allow`, no second record, no record of the denied host and the other entries unchanged. | Hosts, REQ-042 |
| `tests/unit/policy.test.ts::hosts.json: access / the chain of a host for the plugins: the host, then its parents, to the root domain` | Gives a deep host, an IP address and no host. Expects the host and its parents to the root domain, the IP address only, and an empty chain. Expects the same chain in the page data of a URL. | Hosts, REQ-037 |
| `tests/unit/policy.test.ts::server.json / the plugin instances by category, in the order of the file; mask and approval of a source` | Reads a file with sources and classifiers. Expects the instances in the order of the file, the default mask `true`, the given `enabled`, the defaults of `approval`, an empty category and `recordHosts`. Expects `recordHosts` `false` for an empty file. | Server config, REQ-031 |
| `tests/unit/policy.test.ts::server.json / an instance needs name, plugin, description and config; names are unique; approval only for a source` | Parses wrong plugin lists: a missing field, a name two times, `approval` on a classifier, the category `approval-plugin`, an array, and the old key `providers`. Expects an error with the cause for each. | Server config, REQ-031 |
| `tests/unit/policy.test.ts::server.json / adds the missing tools with defaults; keeps the user values and the other keys` | Adds three tools to a file with one disabled tool. Expects the value of the user, a disabled dangerous tool, an enabled other tool, sorted keys and the other keys of the file unchanged. | Tool switches, REQ-020 |
| `tests/unit/policy.test.ts::server.json / a value that is not true or false disables the tool` | Reads a tool with `"enabled": "yes"`. Expects a disabled tool. | Tool switches, REQ-020 |
| `tests/unit/policy.test.ts::server.json / a disabled tool gets a note and an error with the reason` | Describes a disabled dangerous tool and calls it. Expects the `DISABLED:` note with the reason before the description, and an error result without the words upstream or `.json`. | Tool switches, REQ-021 |
| `tests/unit/policy.test.ts::plugin host / the first source with the key gives the value; the case of a key has no effect; the keys without duplicates` | Asks two sources with the same key, a key in another case and a missing key. Expects the value of the first source, the value of the key in another case, no value for the missing key, and each key one time. | Plugin host, REQ-031a |
| `tests/unit/policy.test.ts::plugin host / one approval for all keys of a source in one fill; the values come after it` | Asks for three keys of two sources. One source has an approval plugin that approves. Expects all values and one approval request with the host, the keys of that source and the client name. | Plugin host, REQ-036c |
| `tests/unit/policy.test.ts::plugin host / a refused approval stops the fill; no later source gives the keys; no value is read` | Asks for a key with a refusing approval plugin on the first source and the same key in a second source. Expects an approval error and no read of a value. | Plugin host, REQ-036c |
| `tests/unit/policy.test.ts::plugin host / a source error stops the fill` | Asks a source that fails. Expects a fill error. | Plugin host |
| `tests/unit/policy.test.ts::plugin host / keysOf: all keys of all sources in order; a value of a masked source goes into the scrub` | Asks the keys of values in a masked and an unmasked source. Expects all keys in the order of the sources and no key for an empty value. Expects MASK for the masked value in a text, and the unmasked value unchanged. | Plugin host, REQ-031d, REQ-032 |
| `tests/unit/policy.test.ts::plugin host / scrubs only the values of masked sources` | Reads values of a masked and an unmasked source, then scrubs a result with a text and an image. Expects MASK for the masked value in the text, the unmasked value, and the image unchanged. | Plugin host, REQ-032 |
| `tests/unit/policy.test.ts::plugin host / loads the instances that are on; the approval of a source; "enabled": false turns the approval off; an unknown plugin is an error` | Loads instances of each category, one of them off, and an approval on and off. Expects only the instances that are on and the approval only when it is on. Expects an error for an unknown plugin and for an approval that is not an approval plugin. | Plugin host, REQ-031 |
| `tests/unit/policy.test.ts::values source / gives the values of "values"; the case of a key has no effect; the same keys on each page` | Asks for keys in another case, a number value, a missing key and `constructor`. Expects the values as text, no value for the missing key and the inherited name, and all keys in lowercase. | key-value-source, REQ-035 |
| `tests/unit/policy.test.ts::values source / gives all keys of a value` | Asks the keys of a value that two keys have, and of an unknown value. Expects both keys, then no key. | key-value-source, REQ-035 |
| `tests/unit/policy.test.ts::propagate match-strategy / the key of a field is its hint, if a source has the key; the case has no effect` | Matches a field with a hint in another case and a field with an unknown hint. Expects the key of the first field and no key for the second field. | match-strategy, REQ-039d |
| `tests/unit/policy.test.ts::discovery file / the forms of the host, then of its parents; the login links of the chain without duplicates; a wrong entry is an error` | Reads a discovery file with forms and login links on a root domain and a subdomain. Expects the forms of the subdomain first, then of the root domain, and each login link one time. Expects nothing for another host, and an error for a form without `fields` and a wrong login matcher. | dom-classifier, REQ-039b |
| `tests/unit/policy.test.ts::config folder / a missing config file is a copy of its template; an existing file stays` | Asks for `server.json` and `hosts.json` in an empty folder with one existing file. Expects a copy of the template for the missing file, the existing file unchanged, and no file for a name without a template. | Server config, REQ-043 |
| `tests/unit/policy.test.ts::config folder / the server template has an instance of each plugin, except the approval plugins; each instance has a description` | Parses the template of `server.json`. Expects one instance of each plugin folder in each category except `approval-plugin`, and a valid entry for each instance. | Server config |
| `tests/unit/policy.test.ts::vault source / the system of a page: the nearest node of the file with a system; the keys are its secret names` | Asks the fake vault through a vault file. Expects the secret names of the system as keys, the values of keys in another case, no value for an unknown key, and no keys for an unknown host and `about:blank`. | key-value-source, REQ-034 |
| `tests/unit/policy.test.ts::vault source / asks the vault only for the system of the page, with the vault name` | Records the calls of the fake vault tool for a page with a system and a page without one. Expects one `get-system` and one `get-secret` with the vault name, and no call for the other page. | key-value-source, REQ-034 |
| `tests/unit/policy.test.ts::vault source / keysOf gives each secret name with the value, only in the system of the page` | Asks the keys of a secret value, of an unknown value, and of a value on a page of another system. Expects the secret name, then no key two times. | key-value-source, REQ-034 |
| `tests/unit/policy.test.ts::vault source / needs the vault name and the file; an unknown system is an error of the vault tool` | Makes an instance without a vault name and without a file. Expects an error for each. Asks for a system that the vault does not have. Expects the error of the vault tool. | key-value-source, REQ-034 |
| `tests/unit/policy.test.ts::vault source / a missing file is a new empty file` | Makes an instance with a missing vault file. Expects a new file with an empty host tree, and no keys. | key-value-source, REQ-034 |
| `tests/unit/policy.test.ts::approve-dialog plugin / shows the host, the keys and the client, with the approval timeout; approves only an accepted approval` | Answers the dialog with an accepted approval, an accept without the approval, a decline and an error. Expects approval only for the first answer. Expects the host, the keys and the client in the message, the required field `approve` and the timeout APPROVAL_TIMEOUT (15000 ms). | approval-plugin, REQ-036a |
| `tests/unit/policy.test.ts::approve-dialog plugin / refuses without dialogs` | Asks for an approval without a dialog. Expects a refusal. | approval-plugin, REQ-036a |
| `tests/unit/policy.test.ts::approve-https plugin / refuses with an empty address or fingerprint, without a connection` | Asks with an empty address, an empty fingerprint and an `http:` address. Expects a refusal for each. Expects a fingerprint without case and `:` after the normalization. | approval-plugin, REQ-036b |
| `tests/unit/policy.test.ts::approve-https plugin / sends host, keys and client to /approve with the pinned certificate; no authentication` | Starts a local HTTPS service with a new certificate. Asks with the fingerprint in lowercase. Expects approval and one `POST /approve` with the request and no `Authorization` header. Expects a refusal for the answer `{ "approved": false }`. Needs `openssl`. | approval-plugin, REQ-036b |
| `tests/unit/policy.test.ts::approve-https plugin / sends nothing to an other certificate; refuses without an answer in time` | Asks with a wrong fingerprint. Expects a refusal and no request at the service. Asks a service that does not answer, with a short timeout. Expects a refusal in less than 2 s. Needs `openssl`. | approval-plugin, REQ-036b |
| `tests/unit/policy.test.ts::logger / redacts typed text and form values` | Redacts arguments with a text and a form field. Expects the length in place of each value, and the other fields unchanged. | Logger, REQ-051 |
| `tests/unit/policy.test.ts::logger / a short URL cuts long path segments and query values` | Shortens URLs with long query values and a long path segment. Expects no scheme and cut values with `…`. Expects `about:blank` unchanged. | Logger, REQ-050 |
| `tests/unit/policy.test.ts::logger / a line of the human log has the time, the event and the fields, without level and session` | Formats an event and a long event. Expects the time, the event, the short URL and the fields. Expects a long line cut at LOG_LINE_MAX (160 characters) with `…`, and no stack. | Logger, REQ-050 |
| `tests/unit/policy.test.ts::logger / the level warning writes the errors and the warnings, and no other event` | Opens a log with LOG_LEVEL `warning` and writes one event of each level. Expects only the error and the warning in the JSON log, each with its level. | Logger, REQ-050 |
| `tests/unit/policy.test.ts::logger / two files for each start in the folder of the client; the newest pairs stay` | Makes six old log pairs in a client folder, then opens a log with the client name. Expects the folder name from the client name, ten files after the open, no oldest pair, the events before and after the open in the JSON file, and the short lines in the text file. | Logger, REQ-050 |
| `tests/unit/server.test.ts::redact / replaces typed text and form values` | Redacts the arguments of a call with a text, form fields and a list of values. Expects the length of the text and of each value, and the count of the list. | Logger, REQ-051 |
| `tests/unit/server.test.ts::redact / keeps other values` | Redacts a URL and a flag, and no arguments. Expects no change. | Logger, REQ-051 |
| `tests/unit/server.test.ts::summarizeResult / gives the shape without the content` | Summarizes a result with a text and an image. Expects the types and the sizes, and no content. | Logger, REQ-050 |
| `tests/unit/server.test.ts::environment / sets the browsers, the cache and the temp folder in the tool folder; keeps a browsers path of the user` | Makes the process environment. Expects the browsers folder and the Linux cache folder in the tool folder, the given temp folder, and the browsers path of the user unchanged. | Server process: environment, REQ-014 |
| `tests/unit/server.test.ts::environment / the output files go to the workspace` | Gives a working folder. Expects OUTPUT_DIR in it. | Server process: environment, REQ-014 |
| `tests/unit/server.test.ts::environment / one storage-state file for each workspace in the tool folder, except when the variable gives an other file` | Gives two working folders. Expects two different files with a hash in the name, in the tool folder. Expects the file of `BROWSER_AUTOMATION_X_MCP_STORAGE_STATE` when it is set. | Storage state, REQ-014 |
| `tests/unit/server.test.ts::environment / finds the variables of Playwright MCP` | Gives variables of Playwright MCP and `PLAYWRIGHT_BROWSERS_PATH`. Expects only the `PLAYWRIGHT_MCP_*` variables, sorted. | Server process: environment, REQ-004 |
| `tests/unit/server.test.ts::renderMode / gives HEADLESS only from the setting` | Resolves each value on Linux and macOS. Expects `HEADLESS` only for the value `HEADLESS`. | Server process: environment, REQ-015 |
| `tests/unit/server.test.ts::renderMode / gives HEADED_INVISIBLE by default on WSL and on Linux without a display` | Resolves the default on WSL, on Linux without a display, and with `DISPLAY` or `WAYLAND_DISPLAY`. Expects `HEADED_INVISIBLE` for the first two and `HEADED` for the others. | Server process: environment, REQ-015 |
| `tests/unit/server.test.ts::renderMode / gives HEADED by default on macOS` | Resolves the default on macOS. Expects `HEADED`. | Server process: environment, REQ-015 |
| `tests/unit/server.test.ts::renderMode / gives HEADED with a display, also on WSL, else HEADED_INVISIBLE` | Resolves `HEADED` on WSL with a display, on macOS and on Linux without a display. Expects `HEADED`, `HEADED` and `HEADED_INVISIBLE`. | Server process: environment, REQ-015 |
| `tests/unit/server.test.ts::renderMode / gives HEADED_INVISIBLE on Linux, else stops` | Resolves `HEADED_INVISIBLE` on Linux and on macOS. Expects the mode on Linux and an error that names Xvfb on macOS. | Server process: environment, REQ-015 |
| `tests/unit/server.test.ts::renderMode / stops with an unknown value` | Resolves a value in lowercase. Expects an error. | Server process: environment, REQ-015 |
| `tests/unit/server.test.ts::takeConfigDir / takes --config-dir; a relative path is relative to cwd` | Reads the argument as two words and as one word with `=`. Expects the folder relative to the working folder, and the absolute folder. | Server process: arguments, REQ-019 |
| `tests/unit/server.test.ts::takeConfigDir / the argument is necessary` | Reads no argument. Expects an error that asks for `--config-dir`. | Server process: arguments, REQ-019 |
| `tests/unit/server.test.ts::takeConfigDir / an other argument is an error` | Reads `--config-dir` with each of four old arguments. Expects an error that names the argument. | Server process: arguments, REQ-004 |
| `tests/unit/server.test.ts::takeConfigDir / the server does not start with an other argument` | Starts the server with an unknown argument. Expects exit code 1 and the argument in the error on stderr. | Server process: arguments, REQ-004 |
| `tests/unit/server.test.ts::patchXkbBinDir / sets ./bin for the path of xkbcomp` | Patches a binary with `/usr/bin`. Expects `./bin` and padding with the same length. | Launcher, REQ-017 |
| `tests/unit/server.test.ts::patchXkbBinDir / keeps a patched binary` | Patches a patched binary again. Expects no change. | Launcher, REQ-017 |
| `tests/unit/server.test.ts::patchXkbBinDir / stops when the path is not there exactly one time` | Patches a binary without the path and a binary with the path two times. Expects an error with the count. | Launcher, REQ-017 |
| `tests/unit/server.test.ts::storage state / an entry that the lane changed or added wins; an entry that it did not change keeps the file value` | Merges the state of a lane into a file that another lane changed. Expects the changed and the new cookie of the lane, and the file value of each entry that the lane did not change. | Storage state, REQ-064 |
| `tests/unit/server.test.ts::storage state / an entry that the lane removed goes away, if the file did not change it` | Merges a lane that removed two cookies. Expects the removal of the cookie that the file did not change, and the cookie that the file changed. | Storage state, REQ-064 |
| `tests/unit/server.test.ts::storage state / removes expired cookies` | Merges cookies with past, session and future expiry. Expects no expired cookie. | Storage state, REQ-064 |
| `tests/unit/server.test.ts::storage state / keeps IndexedDB only for the hosts that pass the check (the sites of hosts.json)` | Filters two origins with IndexedDB. Expects IndexedDB only for the host that passes the check, and the localStorage of the other origin. | Storage state, REQ-064 |
| `tests/unit/server.test.ts::storage state / writes the file with mode 0600; a missing or damaged file gives an empty state` | Loads a missing file, writes a state and loads a damaged file. Expects an empty state, mode `0600` and the written cookie, and an empty state again. | Storage state, REQ-064 |
| `tests/unit/server.test.ts::masks / masks the values of secret headers` | Masks a text with the four secret headers in different case and another header. Expects MASK for the values of the secret headers and the other header unchanged. | Call pipeline, REQ-032a |
| `tests/unit/server.test.ts::masks / a file name must be in the output folder; a relative name is relative to it` | Resolves names in and out of OUTPUT_DIR. Expects the path in the folder for relative names and an absolute name in it. Expects no path for a parent path, another absolute path, `.` and an empty name. | Call pipeline, REQ-014a |
| `tests/unit/server.test.ts::lanes / the limits` | Reads the constants. Expects MAX_LANES (3), MAX_TABS_PER_LANE (5) and LANE_IDLE (10 min). | Lanes, REQ-060, REQ-061 |
| `tests/unit/server.test.ts::lanes / closes a lane without a call for the idle time, but not a busy lane` | Checks three lanes: idle, busy and recent. Expects that only the idle lane closes, with the reason `idle`. | Lanes, REQ-066 |
| `tests/unit/server.test.ts::lanes / gives no lane over the maximum` | Opens a lane with a maximum of one open lane. Expects no lane. | Lanes, REQ-060 |
| `tests/unit/server.test.ts::lanes / the status gives the open lanes and the maximum` | Asks the status of one busy lane. Expects the count, the maximum, the browser session, the tabs, the idle time and `busy`. | Lanes, REQ-060 |
| `tests/unit/server.test.ts::lanes / closeAll waits for a close that runs, and that lane saves its state` | Starts the close of a lane whose context gives its storage state late, then closes all lanes. Expects that the close of all lanes does not end before the context gives the state. Expects one write of the storage state. | Lanes, REQ-003 |
| `tests/unit/server.test.ts::lanes / a close after the time limit stops only a Chromium that has a connection, and saves no state` | Closes two lanes whose contexts give no storage state, with a short close time limit. A process stands for the Chromium of each lane. The context of the second lane has no connection to its browser. Expects the end `stopped` for both lanes, that the process of the first lane stops with SIGKILL, and that the process of the second lane runs. Gives the storage states after the time limit. Expects no write of the storage state. | Lanes, REQ-063 |
| `tests/unit/server.test.ts::writeChromePrefs / adds the settings and keeps the other settings of the profile` | Writes the settings into a profile with other settings. Expects the other settings, a normal exit type, no password manager, no leak check and blocked notifications. | Lanes, REQ-016 |
| `tests/unit/server.test.ts::writeChromePrefs / a missing or damaged file gets only the settings` | Writes the settings into a missing file and into a damaged file. Expects only the settings of the server for each. | Lanes, REQ-016 |
| `tests/unit/server.test.ts::tmpDirForChromium / skips a folder with a socket path that is too long` | Gives a long folder and a short folder. Expects the short folder if it can hold the socket, and no folder for the long folder only. | Server process: environment, REQ-014 |
| `tests/unit/server.test.ts::tmpDirForChromium / gives the tool folder first if it can hold the socket` | Asks without folders. Expects the temp folder of the tool. Skipped when the path of the tool folder is too long. | Server process: environment, REQ-014 |
| `tests/unit/server.test.ts::syslibs / maps sonames to packages` | Maps twelve library names, one of them with a package name from the table of exceptions. Expects the `t64` package name first, then the old name. | Launcher, REQ-012 |
| `tests/unit/server.test.ts::syslibs / reads the missing libraries from ldd` | Reads an `ldd` output. Expects only the libraries with `not found`. | Launcher, REQ-012 |
| `tests/unit/result-files.test.ts::result files / an inline snapshot goes into a file; the other sections stay` | Stores a result with an inline snapshot. Expects a link to a new file in the folder of the lane with the line and character counts, the snapshot in the file, and the other sections unchanged. | Call pipeline, REQ-014c |
| `tests/unit/result-files.test.ts::result files / a snapshot file gets the size in its link` | Stores a result with a link to a snapshot file. Expects the line and character counts after the link. | Call pipeline, REQ-014c |
| `tests/unit/result-files.test.ts::result files / a short result stays and a long result goes into a file` | Stores results with a short section, a section of RESULT_INLINE_MAX (4000 characters) and a longer section. Expects the first two unchanged, and a link with the counts and the section in a file for the third. | Call pipeline, REQ-014c |
| `tests/unit/result-files.test.ts::result files / an error result stays` | Stores a long error result with an inline snapshot. Expects no change and no empty snapshot. | Call pipeline, REQ-014c |
| `tests/unit/result-files.test.ts::result files / a link to a file outside the output folder stays unchanged and is not an empty snapshot` | Stores a result with a link to an empty file outside OUTPUT_DIR. Expects no change and no empty snapshot. | Call pipeline, REQ-014c |
| `tests/unit/result-files.test.ts::result files / the text of a result cannot give the snapshot: the last section counts` | Stores a result whose result text has a false snapshot section before the real one. Expects the false section unchanged and the counts only on the last section. | Call pipeline, REQ-014c |
| `tests/unit/result-files.test.ts::result files / finds an empty snapshot, inline and in a file` | Searches results with an empty inline snapshot, a snapshot with text, an empty snapshot file and no snapshot. Expects an empty snapshot only for the first and the third. | Call pipeline, REQ-014d |
| `tests/unit/result-files.test.ts::result files / a new snapshot replaces only the page and the snapshot sections` | Replaces the sections of a result with the sections of a new result. Expects the new page and snapshot sections and the old events section. | Call pipeline, REQ-014d |

## 2. Component tests

None.

## 3. Functional tests

| Test | Description | Verifies |
| --- | --- | --- |
| `tests/functional/tools.test.ts::tools / gives the lane tools and the tools of Playwright MCP, each with the parameter lane` | Lists the tools of the server and of a separate Playwright MCP connection. Expects the lane tools, then each tool of Playwright MCP with the same name and parameters, plus the required parameter `lane`. | REQ-001, REQ-060 |
| `tests/functional/tools.test.ts::tools / no text for the client names upstream, Playwright or the form fill` | Reads the server version, the instructions, the tool list, a result and an error. Expects none of the hidden words, the server name SERVER_NAME, and instructions that start with the mandatory use and name `browser_lane_open`. | REQ-005 |
| `tests/functional/tools.test.ts::tools / navigates, reads a page and follows a link` | Opens the local home page, takes a snapshot, clicks a link and goes back. Expects the title, the heading and the text, the path of the linked page, then the home path. | REQ-001 |
| `tests/functional/tools.test.ts::tools / gives a tool error of upstream back to the client` | Clicks an unknown element reference. Expects an error result. | REQ-001, UI-02 |
| `tests/functional/tools.test.ts::tools / gives an error for an unknown tool` | Calls a tool that does not exist. Expects an error. | REQ-001 |
| `tests/functional/tools.test.ts::tools / takes a screenshot` | Takes a screenshot of the home page. Expects a PNG image in the result. | REQ-001 |
| `tests/functional/tools.test.ts::tools / logs each tool call and its result` | Opens a page and reads the JSON log. Expects the start, client, tool list, browser and lane events, the call with its arguments and its lane, and its result with the error flag and the time. | REQ-050 |
| `tests/functional/tools.test.ts::tools / writes a human log beside the JSON log: short lines without level and session` | Reads the text log beside the JSON log. Expects the client folder, a short line of the call, and each line with the time and the event, at most LOG_LINE_MAX (160 characters), without level and session. | REQ-050 |
| `tests/functional/tools.test.ts::storage state / keeps cookies and localStorage from one session to the next, in a file with mode 0600` | Sets a cookie and a localStorage value in a first server, closes it without a lane close, then starts a second server. Expects both values in both servers, STATE_FILE with mode `0600`, and no value in the log. | REQ-064 |
| `tests/functional/tools.test.ts::logging of secrets / the log has no typed text and no form values by default` | Types a secret and fills it into a form. Expects no secret and a redacted length in the log. | REQ-051 |
| `tests/functional/tools.test.ts::logging of secrets / BROWSER_AUTOMATION_X_MCP_LOG_SECRETS=1 logs the values` | Does the same steps with LOG_SECRETS set to `1`. Expects the secret in the log. | REQ-051 |
| `tests/functional/tools.test.ts::debug log / BROWSER_AUTOMATION_X_MCP_LOG_LEVEL=debug writes the result text into the JSON log only` | Opens a page with LOG_LEVEL `debug`. Expects the result text of the call in the JSON log, not cut, and no result text in the text log. | REQ-050 |
| `tests/functional/tools.test.ts::shutdown / SIGTERM closes the lanes and stops the server` | Opens a page in a lane, then sends SIGTERM to the server. Expects that the server process stops, and the log events `shutdown` and `lane_closed` with the reason `SIGTERM`. | REQ-003, REQ-063 |
| `tests/functional/tools.test.ts::shutdown / SIGTERM saves the storage state of each open lane and stops each Chromium` | Opens two lanes on two hosts, and sets a cookie and a localStorage value in each lane after the page load. Sends SIGTERM to the server. Expects that the server process and each Chromium of the lanes stop, the values of both lanes in STATE_FILE, and after the log event `shutdown` one `state_saved` and one `lane_closed` with the reason `SIGTERM` for each lane, without `state_save_failed` and `shutdown_timeout`. | REQ-003, REQ-063, REQ-064 |
| `tests/functional/tools.test.ts::shutdown / SIGINT saves the storage state of each open lane and stops each Chromium` | Does the same steps with SIGINT. Expects the same result with the reason `SIGINT`. | REQ-003, REQ-063, REQ-064 |
| `tests/functional/tools.test.ts::shutdown / SIGHUP saves the storage state of each open lane and stops each Chromium` | Does the same steps with SIGHUP. Expects the same result with the reason `SIGHUP`. | REQ-003, REQ-063, REQ-064 |
| `tests/functional/tools.test.ts::shutdown / a signal stops the server and Chromium when a lane does not close` | Opens a page that hangs after the call, then sends SIGTERM to the server. Expects that the server process stops, not before SHUTDOWN_TIMEOUT (1500 ms), that each Chromium of the lane stops, the log event `shutdown_timeout` with the level `warning` and no `lane_closed`. | REQ-003 |
| `tests/functional/tools.test.ts::shutdown / a signal waits for a lane that closes already: the lane keeps its logins` | Sets a cookie after the page load and makes the page busy for a time. Calls `browser_lane_close`, then sends SIGTERM to the server before the call ends. Expects that the server process and each Chromium of the lane stop, the cookie in STATE_FILE and no profile folder of the lane. Expects after the log event `shutdown` the event `lane_closed` with the reason `tool`, without `state_save_failed` and `shutdown_timeout`. | REQ-003, REQ-063, REQ-064 |
| `tests/functional/tools.test.ts::shutdown / a closed input stream stops the server and Chromium when a lane does not close` | Opens a page that hangs after the call, then closes the input stream of the server. Expects that the server process and each Chromium of the lane stop, the log event `shutdown_timeout` with the reason `stdin closed`, and no `lane_closed`. | REQ-003 |
| `tests/functional/tools.test.ts::lane with a page that hangs / browser_lane_close stops the Chromium of the lane and answers; an other lane keeps its logins` | Opens two lanes on two hosts and saves a cookie of each lane with a page load. Sets one more cookie in the first lane, makes its page hang, and calls `browser_lane_close` for it. Expects a result without an error that tells that the logins are not saved, not before LANE_CLOSE_TIMEOUT (5000 ms), no Chromium and no profile folder of that lane, the two saved cookies and not the last cookie in STATE_FILE, and the log event `lane_close_timeout` with the level `warning`, the event `lane_closed`, and no event with the level `error`. Expects an error for a later call with that lane ID, and that the other lane has its Chromium, its cookie and opens a page. | REQ-063, REQ-064 |
| `tests/functional/forms.test.ts::form filling / browser_type fills text fields found by ref` | Types into a text field and a text area by reference. Expects both values, also a line break. | REQ-001 |
| `tests/functional/forms.test.ts::form filling / browser_type replaces the value of a field` | Types two texts into the same field. Expects only the second text. | REQ-001 |
| `tests/functional/forms.test.ts::form filling / browser_fill_form fills all field types and the form submits them` | Fills text, email, password, number, date, text area, select, radio, checkbox and slider fields, selects two options and submits. Expects each submitted value. | REQ-001 |
| `tests/functional/forms.test.ts::form filling / browser_fill_form can clear a checkbox` | Sets a checkbox, then clears it. Expects checked, then not checked. | REQ-001 |
| `tests/functional/forms.test.ts::form filling / the browser blocks submit of a form with an empty required field` | Clicks the submit button of an empty form. Expects the same page. | REQ-001 |
| `tests/functional/forms.test.ts::form filling / browser_type with slowly sends key events` | Types three characters slowly. Expects three key events and the live greeting of the page. | REQ-001 |
| `tests/functional/forms.test.ts::form filling / browser_type with submit presses Enter` | Types a query with submit. Expects the search result text of the page. | REQ-001 |
| `tests/functional/forms.test.ts::form filling / a field that the page shows after a click can be filled` | Clicks a checkbox that shows a hidden field, takes a snapshot and types into the field. Expects the value. | REQ-001 |
| `tests/functional/forms.test.ts::form filling / browser_press_key types into the focused field` | Clicks a field, presses a key and Enter. Expects the search result with the key. | REQ-001 |
| `tests/functional/lanes.test.ts::lanes / each lane has its own tabs, also in parallel` | Opens two lanes and navigates both at the same time to different pages. Expects the page of each lane in its snapshot and its tab list only. | REQ-061, REQ-062 |
| `tests/functional/lanes.test.ts::lanes / gives busy at the maximum of lanes; browser_lanes gives the status` | Opens MAX_LANES (3) lanes, then one more. Expects the busy error, then the status with each lane. Closes one lane. Expects two open lanes and a successful open. | REQ-060, REQ-062 |
| `tests/functional/lanes.test.ts::lanes / a call without a lane or with an unknown lane fails` | Calls a tool without `lane` and with an unknown lane. Expects an error that asks for the parameter, then an error that the lane is not open. | REQ-061 |
| `tests/functional/lanes.test.ts::lanes / browser_close closes the lane` | Opens a page in a lane, then calls `browser_close`. Expects the close text, an error for a later call, and the log event `lane_closed` with the reason `tool`. | REQ-063 |
| `tests/functional/lanes.test.ts::lanes / a lane has a maximum of 5 tabs; a popup over the limit closes` | Opens tabs up to MAX_TABS_PER_LANE (5), then one more tab and a popup. Expects an error for the tab, the note of the closed popup, and five tabs. | REQ-060 |
| `tests/functional/lanes.test.ts::lanes / a lane gets the logins of the lanes that closed before it opened` | Sets a cookie in a lane and closes it, with a second lane open. Opens a third lane. Expects the cookie in the third lane, and not in the second lane. | REQ-064 |
| `tests/functional/lanes.test.ts::lanes / browserSession: required; fresh starts without logins and saves; isolated starts without logins and saves nothing` | Opens a lane without and with a wrong browser session. Expects errors. Saves a cookie in a `normal` lane, then uses `isolated` and `fresh` lanes. Expects no saved login in both, the text of the browser session, the cookie of the `fresh` lane in a new lane, and no cookie of the `isolated` lane. | REQ-062, REQ-064 |
| `tests/functional/lanes.test.ts::lanes / the logins of a lane go into the storage state at each page load, before the lane closes` | Sets a cookie and loads another page in an open lane. Expects the cookie in STATE_FILE while the lane is open. | REQ-064 |
| `tests/functional/lanes.test.ts::lanes / the files of a lane are in its folder; the lane close deletes them (REQ-014b, REQ-014c)` | Opens a page and evaluates a long and a short result. Expects a snapshot link in the folder of the lane with the counts, a link for the long result, the short result inline, and no folder after the close. | REQ-014b, REQ-014c |
| `tests/functional/lanes.test.ts::lanes / takes one more snapshot of a page that was blank (REQ-014d)` | Opens a page that is blank and then loads itself again. Expects the heading of the second load and the log event `snapshot_again`. | REQ-014d |
| `tests/functional/lanes.test.ts::lanes / a file name must be in the output folder` | Saves a snapshot with a parent path, then with a plain name. Expects an error, then a file in OUTPUT_DIR that stays after the lane closes. | REQ-014a |
| `tests/functional/lanes.test.ts::lanes / masks the values of secret headers` | Sets a cookie and sends a request with an `Authorization` header, then reads the request details. Expects MASK for the header and no secret value. | REQ-032a |
| `tests/functional/lanes.test.ts::lanes / masks the values of secret headers in a file of the call` | Sends a request with an `Authorization` header, then saves the request details into a file of OUTPUT_DIR. Expects MASK for the header in the file, no secret value, and the log event `mask_file`. | REQ-032a |
| `tests/functional/lanes.test.ts::lane process / a click or a key press of the user keeps the lane open; the profile folder goes away at close` | Opens a lane in the test process with a short idle time and clicks into the page. Expects the profile settings, the click as activity, an open lane before the idle time, a closed lane after it, and no profile folder. | REQ-066, REQ-065 |
| `tests/functional/lanes.test.ts::lane process / the idle close of a lane with a page that hangs stops its Chromium` | Opens a lane in the test process with a short idle time and a short close time limit, saves a cookie with a page load, and makes the page hang. Runs the idle check after the idle time. Expects that the check ends, no open lane, no Chromium and no profile folder of the lane, and STATE_FILE unchanged. | REQ-066, REQ-063 |
| `tests/functional/lanes.test.ts::lane process / deletes the lane folders of servers that do not run` | Makes a lane folder of a stopped process and of the test process. Expects only the folder of the test process. | REQ-065 |
| `tests/functional/xvfb.test.ts::xvfb / starts on a free display, registers it and stops` | Starts two Xvfb processes. Expects two displays from XVFB_FIRST_DISPLAY (99), a record with the PID of the server, and no record after the stop. Linux only. | REQ-018 |
| `tests/functional/xvfb.test.ts::xvfb / keeps the Xvfb of a server that runs, and kills the Xvfb of a server that stopped` | Changes the record of one of two Xvfb processes to a stopped server, then cleans. Expects that this Xvfb stops and its record goes away, and that the other Xvfb runs. Linux only. | REQ-018 |
| `tests/functional/xvfb.test.ts::xvfb / a server that is a zombie does not run: the cleanup removes its Xvfb` | Writes a zombie process as the server of an Xvfb, then cleans. Expects no record. Linux only. | REQ-018 |
| `tests/functional/xvfb.test.ts::xvfb / stops Xvfb when its server gets SIGKILL` | Starts Xvfb in a child process, then kills the child with SIGKILL. Expects that Xvfb stops, and no record after a clean. Linux only. | REQ-018 |
| `tests/functional/xvfb.test.ts::xvfb / SIGHUP saves the storage state of the lane and stops Chromium and Xvfb` | Opens a page with `RENDER_MODE` `HEADED_INVISIBLE` and sets a cookie after the page load. Sends SIGHUP to the server. Expects that the server process and Xvfb stop, the cookie in STATE_FILE, and the log events `shutdown` and `lane_closed` with the reason `SIGHUP`, without `state_save_failed` and `shutdown_timeout`. Linux only. | REQ-003, REQ-018 |
| `tests/functional/xvfb.test.ts::xvfb / SIGHUP to the process group of the server saves the storage state of the lane and stops Xvfb` | Starts the server as the leader of its own process group, with `RENDER_MODE` `HEADED_INVISIBLE`. Opens a page and sets a cookie after the page load. Sends SIGHUP to the process group of the server. Expects that the server process and Xvfb stop, the cookie in STATE_FILE, and the log event `lane_closed` with the reason `SIGHUP`, without `state_save_failed` and `shutdown_timeout`. Linux only. | REQ-003, REQ-018 |
| `tests/functional/xvfb.test.ts::xvfb / SIGTERM to the process group of the server saves the storage state of the lane and stops Xvfb` | Does the same steps with SIGTERM. Expects the same result with the reason `SIGTERM`. Linux only. | REQ-003, REQ-018 |
| `tests/functional/xvfb.test.ts::xvfb / SIGINT to the process group of the server saves the storage state of the lane and stops Xvfb` | Does the same steps with SIGINT. Expects the same result with the reason `SIGINT`. Linux only. | REQ-003, REQ-018 |
| `tests/functional/xvfb.test.ts::xvfb / keeps Xvfb until each lane is closed: a lane that closes after an other lane keeps its logins` | Opens two lanes on two hosts with `RENDER_MODE` `HEADED_INVISIBLE` and sets a cookie in each lane. Makes the page of the first lane busy for a time, then closes the server. Expects the cookies of both lanes in STATE_FILE, and after the log event `shutdown` one `state_saved` and one `lane_closed` for each lane, without `state_save_failed` and `shutdown_timeout`. Linux only. | REQ-018, REQ-003, REQ-064 |
| `tests/functional/xvfb.test.ts::xvfb / server without a display / runs a headed browser on Xvfb and ignores the variables of Playwright MCP` | Starts the server with `RENDER_MODE` `HEADED`, `PLAYWRIGHT_MCP_HEADLESS` and no display, then opens a page. Expects no `Headless` in the user agent, the render mode `HEADED_INVISIBLE` and the log event `ignored`. Linux only. | REQ-015, REQ-004 |
| `tests/functional/xvfb.test.ts::xvfb / server without a display / denies a permission without a prompt` | Asks the page for the notification permission. Expects `denied`. Linux only. | REQ-016 |
| `tests/functional/xvfb.test.ts::xvfb / server without a display / stops Chromium and Xvfb when the last lane closes, and starts them again for a new lane` | Closes the last lane, then opens a page. Expects that the first Xvfb stops, the log event `browser_stopped`, and a new running Xvfb. Linux only. | REQ-018, REQ-065 |
| `tests/functional/xvfb.test.ts::xvfb / server without a display / stops Xvfb with the server` | Closes the server. Expects that its Xvfb stops. Linux only. | REQ-018 |
| `tests/functional/policy.test.ts::config folder / a missing config file is a copy of its template; the server adds the tools` | Starts the server with an empty config folder and opens a page. Expects `hosts.json` equal to its template, the plugin instances of the template in `server.json`, and a tool entry that is on. | REQ-019, REQ-043, REQ-020 |
| `tests/functional/policy.test.ts::host access / a denied host is not opened` | Opens a denied host. Expects the error with the reason and `about:blank`. | REQ-040 |
| `tests/functional/policy.test.ts::host access / a redirect and a click to a denied host end on about:blank` | Opens an allowed page that redirects to a denied host, then clicks a link to it. Expects the error and `about:blank` for each. | REQ-041 |
| `tests/functional/policy.test.ts::tool switches / server.json gets a tool entry for each tool; dangerous tools are disabled; other keys stay` | Reads `server.json` after the start. Expects one entry for each listed tool, disabled DANGEROUS_TOOLS, the tool that the test disabled, an enabled other tool and the plugin instances unchanged. | REQ-020 |
| `tests/functional/policy.test.ts::tool switches / a disabled tool stays in the list and fails with the reason` | Lists the tools and calls two disabled tools. Expects the `DISABLED:` note, and an error result with the reason for a dangerous tool and without a reason for another tool. | REQ-021 |
| `tests/functional/policy.test.ts::tool switches / a change of a tool switch in server.json gives tools/list_changed and a new tool list` | Enables a disabled tool in `server.json` while the server runs. Expects `notifications/tools/list_changed` within 5 s, and the tool in the new list without the `DISABLED:` note; then no further notification for 2.5 s without a change. | REQ-002, REQ-020 |
| `tests/functional/policy.test.ts::host access / with defaultAccess "deny", only allowed hosts open; without recordHosts, hosts.json stays` | Opens an allowed host and a host without a node, with `defaultAccess` `deny`. Expects the refusal of the second host and `hosts.json` unchanged. | REQ-040, REQ-042 |
| `tests/functional/policy.test.ts::host access / recordHosts records each loaded host in hosts.json; the other entries stay` | Opens two hosts with `recordHosts` `true`. Expects both hosts with `allow` and the denied entry unchanged. | REQ-042, QAS-006 |
| `tests/functional/policy.test.ts::form fill / the same fill after the submit gets no second fill` | Opens a login page that shows the login form again after the submit, then takes a snapshot. Expects one submission with the vault values and the log event `fill_failed`. | REQ-038 |
| `tests/functional/policy.test.ts::form fill / a second step on the same URL with other keys gets a fill in the same call` | Opens a page that asks for the username, then for the password on the same URL. Expects one submission with both values and the page after the submit. | REQ-030 |
| `tests/functional/policy.test.ts::form fill / a page without a classified field gets no fill; no fill_no_field outside a login flow` | Opens a page without fields and a host without learned forms. Expects no submission and no `fill_no_field` for the page without fields. | REQ-030 |
| `tests/functional/policy.test.ts::form fill without a key / a field whose hint is no key of a source gets no fill` | Opens a page with a learned field whose hint no source has. Expects no submission and the log event `fill_no_value`. | REQ-031c, REQ-039d |
| `tests/functional/policy.test.ts::fill without a submit method / a form without a submit method gets the values and no submit` | Opens a login page with a learned form without `submit`, with the `heuristic` classifier off. Expects no submission, the login page, MASK for the value of each field, and the log event `fill_filled`. | REQ-038, REQ-030 |
| `tests/functional/policy.test.ts::files of a call / a text file that a call writes gets *** for masked values` | Opens a page with a learned form. The page after the submit shows the vault values. Saves a snapshot with a file name. Expects MASK and no vault value in the file, and the log event `scrub_file`. | REQ-032 |
| `tests/functional/policy.test.ts::heuristic fields / with "fields": true, the heuristic classifier fills a login form that nobody learned` | Opens a login page without a learned form, with the heuristic fields on. Expects one submission with the vault values. | REQ-039c |
| `tests/functional/policy.test.ts::heuristic fields / with "fields": false, a form that nobody learned gets no fill` | Opens the same page with the default config. Expects no submission. | REQ-039c |
| `tests/functional/policy.test.ts::approval / one dialog for all keys of the fill; the fill follows the approval` | Opens a login page with a vault source that has `approve-dialog`, and a client that approves. Expects one dialog with the keys, the host and the client, without a value or the URL. Expects the submission with the vault values and the log event `fill_approved`. | REQ-036a, REQ-036c |
| `tests/functional/policy.test.ts::approval / a declined approval stops the fill; no later source fills the field` | Does the same with a client that declines. Expects no submission, the note of UI-02 without the words fill, provider or plugin, the log event `fill_refused` and an empty password field. | REQ-036c |
| `tests/functional/policy.test.ts::discovery recorder / writes the fields that the user filled with the keys of the values, and the button that the user clicked` | The agent types into one field. The page then fills another field and clicks the button as the user. Expects a form with the key of the value of the user and the clicked button, no field of the agent, no new call of the agent, the user events with the time, and no value in the log. | REQ-039, REQ-039a, REQ-031d, REQ-031e |
| `tests/functional/policy.test.ts::discovery recorder / a login: the vault gives the keys; the link that the user followed goes into login; no value is written` | The page follows a sign-in link and logs in as the user. Expects the fields with the vault keys, the submit button, the followed link in `login`, the log event `user_followed`, and no vault value in the log and the file. | REQ-039, REQ-039a |
| `tests/functional/policy.test.ts::discovery recorder / a subdomain: the forms and the login link go into the node of the root domain` | Does the same login on a subdomain. Expects the form and the login link in the node of the root domain, and no node for the subdomain. | REQ-039a |
| `tests/functional/policy.test.ts::discovery recorder / a submit without a button: the submit button of the form, else "enter"; a field without a key gets its name; a form without a shared selector is a new form` | Submits a form without a button with Enter, then a form with a submit button. Expects `enter` for the first form, the button for the second form, the field names as keys, and two forms. | REQ-039a |
| `tests/functional/policy.test.ts::discovery recorder / a match replaces a name in the form with the selector; the user can change the file while the server runs` | Changes the discovery file while the server runs, then records a field of a learned form. Expects the new key in place of the old name, the other keys of the node, and the entry of the user. | REQ-039a |
| `tests/functional/policy.test.ts::selectors and submits / the server fills a field of a CSS selector and clicks the first visible submit` | Learns a field by a CSS selector and two submit matchers, the first one missing. Expects the page after the submit and a click of the `discovery` classifier. | REQ-039b, REQ-038, REQ-031b |
| `tests/functional/policy.test.ts::selectors and submits / "enter" in submit presses Enter in the last field` | Learns a field with the submit `enter`. Expects the submission with the value and a submit with Enter. | REQ-039b, REQ-038 |
| `tests/functional/policy.test.ts::host check after an auto-submit / a redirect to a denied host after a submit stops the chain before the next fill` | Opens a page that sends the username to a denied host. Expects the navigation error, no fill on the denied host, one submit, and `about:blank`. | REQ-030, REQ-041 |
| `tests/functional/policy.test.ts::login link / a visible login link of a host with keys gets one click; the login page gets the fill; then the server opens the start URL again` | Opens a shop page with a learned sign-in link. Expects one submission with the vault values, the shop page in the result, the events `login_clicked`, `auto_login` and `login_return`, and no second click on the next visit. | REQ-030a |
| `tests/functional/policy.test.ts::login link / no click when the link text shows the login, or when no source has keys for the host` | Opens the shop page with a link text after the login, then without vault keys for the host. Expects the shop page and no click for each. | REQ-030a |
| STP-OI-02 | Runs the launcher in a tool folder without a runtime, then with a wrong checksum of Node.js, then as a host without fonts. Expects Node.js NODE_VERSION and only Chromium in the tool folder, an error and no archive for the wrong checksum, and the fonts FONT_PACKAGES with a fontconfig file. | REQ-010, REQ-011, REQ-013 |

## 4. Integration tests

| Test | Description | Verifies |
| --- | --- | --- |
| `tests/unit/policy.test.ts::vault tool contract / the vault tool has the options and commands of the vault provider` | Runs the help of the command `creds` of maya-creds on PATH. Expects the option `--vault NAME`, the commands `get-system` and `get-secret` with their arguments, and no `list` command. Skipped when `creds` is not on PATH. | REQ-034 |
| `tests/online/online.test.ts::public pages / example.com: reads the page and follows the link` | Opens example.com, reads the snapshot and clicks the first link. Expects the title, the text and another host. Skipped when the site is not reachable or `BROWSER_AUTOMATION_X_MCP_OFFLINE` is `1`. | REQ-001 |
| `tests/online/online.test.ts::public pages / httpbin.org: fills and submits the order form` | Fills the order form of httpbin.org and submits it. Expects each value in the answer of the site. Skipped as above. | REQ-001 |
| `tests/online/online.test.ts::public pages / wikipedia.org: searches with a typed query` | Types a query into the search field of Wikipedia with submit. Expects the article title. Skipped as above. | REQ-001 |

## 5. QAS tests

| Test | Description | Verifies |
| --- | --- | --- |
| STP-OI-01 | Runs `run.sh test` in each container. Expects no OS install and no failure. | QAS-001 |
| `tests/functional/policy.test.ts::form fill / the server fills and submits; the client sees the page after the submit and *** for masked values` | Opens a page with a learned form of four fields. Expects one submission with the vault and the plain values, the page after the submit, MASK for the vault values in the page, no vault value in the result, the snapshot and the log, no hidden word, a click of the `heuristic` classifier, and `fill_no_field` after FLOW_WAIT (3000 ms). | QAS-002 |

## 6. Manual tests

| Test | Description | Verifies |
| --- | --- | --- |
| M-01 | Preconditions: `run.sh install` is done. An MCP config file has the server as section 9.2 of DESIGN says. 1. Run `claude -p` with `--mcp-config <file>` and the prompt "Open https://example.com and give the title." Expected: the answer gives the title "Example Domain". 2. Read the newest `.log` file of the client. Expected: an entry `client_ready` and an entry `tool_call` for `browser_navigate`. | REQ-001, REQ-050 |
| M-02 | Preconditions: Linux, `RENDER_MODE` `HEADED_INVISIBLE`, a lane open. 1. Open a page with a login form on `http://127.0.0.1` and submit it. Expected: no bubble of the password manager. 2. Fill an address form on the same host. Expected: no address bubble. 3. Open `https://amazon.pl` and take a screenshot. Expected: no translate bubble covers the page. | REQ-016 |

## 7. Other tests

| Test | Description | Verifies |
| --- | --- | --- |
| `tests/static/types.test.ts::tsc --noEmit finds no type error` | Runs the TypeScript compiler in strict mode without output on the tool folder. Expects exit code 0. | `none` |
| `tests/static/lint.test.ts::eslint finds no problem` | Runs ESLint on the tool folder with a maximum of 0 warnings. Expects exit code 0. | `none` |

## 8. Open issues

- **STP-OI-01** — [#11](https://github.com/npstash/maya-agent-kit/issues/11): a start in clean Ubuntu 22.04 and 24.04 containers.
- **STP-OI-02** — [#38](https://github.com/npstash/maya-agent-kit/issues/38): tests of the launcher requirements REQ-010, REQ-011 and REQ-013.
