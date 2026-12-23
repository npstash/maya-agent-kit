# Versioning

## Changelog

A versioned artifact is an output with a version number, e.g. a package, an image, an app or a tag.
Keep a file `RELEASES.md` at the root of each repository, project and tool that has versioned artifacts.

- Start the file with the title `# Releases`.
- Add an entry for each new version in the commit that sets the version.
- Put the newest entry at the top.
- Do not change the entry of an earlier version. You can correct a commit ID that a rebase or a squash changed.

### Header

- Write the header of each entry as `## <version> — <date> — <commit>`.
- `<date>`: the UTC date of the commit that sets the version.
- `<commit>`: the 12-character ID of the last commit before the commit that sets the version.
- If the item has more than one versioned artifact, start the header with the package name of the artifact:
  `## <package> <version> — <date> — <commit>`.

### Sections

- Put each change into one of these sections, in this order: `### Functional changes`, `### UI changes`,
  `### Bug fixes`, `### Quality attributes`.
- Put into "Quality attributes" only a change of a quality attribute scenario or of its measure.
- Omit an empty section.
- Write each change as a sentence for the user of the item. Do not summarize the diff.
- If the SDD of the item gives the change an ID, write the ID, e.g. REQ-004, UI-01 or QAS-012.
  Do not copy the text of the requirement or of the scenario.

```markdown
# Releases

## 0.4.0 — 2026-10-29 — 4abf63da3ce0

### Functional changes
- The app connects again after a change of the network (REQ-004).

### UI changes
- The status area has a fixed height of three lines (UI-01).

### Bug fixes
- A long error does not move the buttons.

### Quality attributes
- The background uses half of the GPU time of the version before (QAS-012).
```

## Releases from other branches

- You can make a release from a branch that is not the default branch.
- Its version is `<x.y.z>-<branch>-<commit>`. `<x.y.z>` is the version in the branch. `<branch>` is the
  branch name, with `-` for each `/`. `<commit>` is the 12-character ID of the commit that you build.
- Mark it as a pre-release. Do not add an entry to `RELEASES.md`.
