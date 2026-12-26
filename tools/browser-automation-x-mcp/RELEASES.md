# Releases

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
