# Versioning

## Changelog

Keep a file `RELEASES.md` at the root of each repository, project and tool that has versioned artifacts.

- Add an entry for each new version in the same commit as the change of the version.
- Put the newest entry at the top. Do not change the entry of an earlier version.
- Give each entry the version, the UTC date and the 12-character ID of the last commit before the entry.
- Put each change into one of these sections: functional changes, UI changes, bug fixes, quality attributes.
- Omit an empty section.
- Write each change for the user of the item. Do not summarize the diff.
- Give the ID of the requirement or of the quality attribute scenario, if the item has one.

```markdown
# Releases

## 0.4.0 — 2026-10-29 — 4abf63da3ce0

### Functional changes
- The app reconnects after a network change (REQ-004).

### UI changes
- The status area has a fixed height of three lines (UI-01).

### Bug fixes
- A long error does not move the buttons.

### Quality attributes
- The background uses half of the GPU time of the version before (QAS-012).
```
