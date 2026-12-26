# Releases

## 0.1.5 — 2026-12-26 — 694296c49402

### Functional changes
- REQ-050: the log gives the level `warning` to each abnormal event that the server handled. The requirement gives the meaning of each level, and the events that LOG_LEVEL selects. These seven events had the level `error`: `tools_config_invalid`, `source_error`, `approval_error`, `classifier_error`, `match_error`, `page_script_error`, `state_save_failed`. With LOG_LEVEL `error`, the log does not have them now. These five events had the level `info`: `fill_failed`, `snapshot_again`, `ignored`, `tmp_dir_fallback`, `xvfb_no_setpriv`. With LOG_LEVEL `warning`, the log has them now. With the default LOG_LEVEL `info`, the log has the same events and the same fields as before.
- REQ-003: the requirement names no log event. The behaviour did not change.
- REQ-004: the requirement names no log event. The behaviour did not change.
- REQ-014: the requirement names no log event. The behaviour did not change.
- REQ-014d: the requirement names no log event. The behaviour did not change.
- REQ-018: the requirement names no log event. The behaviour did not change.
- REQ-020: the requirement names no log event. The behaviour did not change.
- REQ-030: the requirement names no log event. The behaviour did not change.
- REQ-030a: the requirement names no log event. The behaviour did not change.
- REQ-036c: the requirement names no log event. The behaviour did not change.
- REQ-038: the requirement names no log event. The behaviour did not change.
- REQ-063: the requirement names no log event. The behaviour did not change.
- REQ-064: the requirement names no log event. It says that STATE_FILE keeps its content after a save that failed. The behaviour did not change.
- AC-01: the text names the exception of REQ-011 for the install of packages. The behaviour did not change.
- Server process, Page code: the text names each operation of the interface. The behaviour did not change.
- Server process, Plugin host: the text names each operation of the interface. The behaviour did not change.
- Server process, dom-classifier: the form fill uses the interface. The behaviour did not change.
- Server process, match-strategy: the form fill uses the interface. The behaviour did not change.

## 0.1.4 — 2026-12-25 — 32e242fb6df4

### Bug fixes
- The server saves the logins of the open lanes and stops when it gets SIGHUP (REQ-003).
- The close of a lane with a page that hangs ends: the server stops the browser of that lane (REQ-063).
- A signal to the process group of the server keeps the logins of the lanes on Xvfb (REQ-003).
- The shutdown waits for a lane that closes already: that lane keeps its logins (REQ-003).

## 0.1.3 — 2026-12-25 — 40c10b2e1ca8

### Bug fixes
- The logins of the open lanes stay when the server stops by SIGTERM or SIGINT (REQ-003).
- The server stops when the client closes the connection and a page hangs (REQ-003).
- A lane keeps its logins when it closes after an other lane on Xvfb (REQ-018).

## 0.1.2 — 2026-12-22 — a2259323123f

### Functional changes
- The vault provider runs the command `creds` of the apt package maya-creds. Install maya-creds on the host.

## 0.1.1 — 2026-12-19 — d9747bde1427

### Bug fixes
- The form fill fills a field that the page makes read-only until it gets the focus (REQ-030).
