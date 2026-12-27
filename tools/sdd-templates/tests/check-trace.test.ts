import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import type { Finding, Group } from '../src/check-trace.ts';
import { check } from '../src/check-trace.ts';
import { flowchart, sequence } from '../src/sdd-diagrams.ts';

const root = join(import.meta.dirname, '..');
const templates = join(root, 'templates');
const VERSION = '**SDD template version:** 2';

type Files = Record<string, string>;

/** The files of a small project of a full SDD, without a defect. The key is the path in the project. */
function shop(): Files {
  return {
    'src/orders.py': 'class OrderService: ...\n',
    'tests/test_orders.py': 'def test_save(): ...\ndef test_list(): ...\ndef test_fast(): ...\n',
    'sdd/PRD.md': `# Product Requirements Document (PRD) — Shop

${VERSION}

## Terms

- **Order:** A request of a user for a product.

## 1. Goal and context

## 2. Target group

## 3. Success criteria (metrics)

## 4. Scope

## 5. User stories

### S-01 — Order

As a user, I order a product, so that I get it.

## 6. Drivers

- **D-01** — Low cost of operation

## 7. Constraints

- **C-01** — The system runs on Linux

## 8. Open issues
`,
    'sdd/SRS.md': `# Software Requirements Specification (SRS)

${VERSION}

**Requirement format:** EARS

## Terms

None.

## 1. Orders

#### REQ-001 — Save an order

When the user sends an order, the system shall save it.

#### REQ-002 — List the orders

The system shall list the orders.

## User interface

### UI-01 — Orders

- **Purpose:** The user sees the orders.

## PRD map

| PRD entry | Requirements |
| --- | --- |
| S-01 | REQ-001, UI-01 |
| D-01 | none |
| no PRD entry | REQ-002 |

## Open issues

## Default values
`,
    'sdd/QAS.md': `# Quality Attribute Scenarios (QAS) — Shop

${VERSION}

## Terms

None.

## QAS-001 — Fast list

- **Quality attribute:** Performance
- **Response measure:** 1 s

## Scenario register

| ID | Attribute | Measure |
| :-: | :-: | :-: |
| QAS-001 | Performance | 1 s |

## PRD map

| PRD entry | Scenarios |
| --- | --- |
| D-01 | QAS-001 |
| C-01 | none |

## Open issues

## Default values
`,
    'sdd/DESIGN.md': `# Design — Shop

${VERSION}

## Terms

None.

## 1. Constraints

### 1.1 Design constraints

- **DC-01** — One process

### 1.2 PRD map

| Entry | DESIGN items |
| --- | --- |
| D-01 | AC-01 |
| C-01 | 9 |
| DC-01 | AC-01 |

## 2. Architecture choices

### AC-01 — Cache of the list

- **Scenarios:** QAS-001
- **Requirements:** REQ-002
- **ADRs:** none

## 3. System context (C4 level 1)

\`\`\`mermaid
flowchart TD
    U[User<br/><i>person</i>] -->|uses, HTTPS| S[Shop<br/><i>this system</i>]
\`\`\`

## 4. Containers (C4 level 2)

\`\`\`mermaid
flowchart TD
    U[User] -->|HTTPS| A
    subgraph S[Shop]
        A[API] -->|SQL| D[(Database)]
        A --> L[Logger]:::utility
    end
\`\`\`

## 5. Components (C4 level 3)

## 6. Interfaces

### 6.1 Container interfaces

| Container | Operation | Description |
| --- | --- | --- |
| API | \`POST /orders\` | Saves an order. |

## 7. Key flows

### KF-01 — Order

- **Story, requirements or operations:** S-01

\`\`\`mermaid
sequenceDiagram
    participant U as User
    U->>Shop: order
    U->>API: POST /orders
    API->>Database: insert
    API-->>U: 201
\`\`\`

## 8. Data model

## 9. Deployment

## 10. Open issues

- **DESIGN-OI-01** — #12

## 11. Default values
`,
    'sdd/TRACE.md': `# Requirement Trace (TRACE) — Shop

${VERSION}

## Terms

None.

## 1. Requirements

| Requirement | Container | Component | Module |
| --- | --- | --- | --- |
| REQ-001 | API | — | \`src/orders.py\` |
| REQ-002 | API | — | — |
| UI-01 | API | — | — |

## 2. Open issues
`,
    'sdd/STP.md': `# Software Test Plan (STP) — Shop

${VERSION}

## Terms

None.

## Test environment

The tests use no test double.

## 1. Automatic tests

- **Framework:** pytest
- **Command:** \`run.sh test\`
- **Marks:** none
- **Needs:** none

| Item | Tests |
| --- | --- |
| REQ-001 | \`tests/test_orders.py::test_save\` |
| REQ-002 | \`tests/test_orders.py::test_list\` |
| UI-01 | \`tests/test_orders.py::test_list\` |
| QAS-001 | \`tests/test_orders.py::test_fast\` |
| DESIGN 6.1 | \`tests/test_orders.py\` |

## 2. Manual tests

- **Framework:** manual
- **Needs:** none

### M-01 — Order

Preconditions: none.

1. Send an order. Expected: it is in the list.

| Item | Tests |
| --- | --- |
| REQ-001 | M-01 |

## Open issues
`,
    'sdd/ADL.md': `# Architecture Decision Log (ADL)

${VERSION}

## Log
`,
  };
}

const SERVICE_VERSION = `${VERSION}/Service`;

/** The shop as a service SDD: no stories, no SRS, no QAS, the short form of PRD, and the items of DESIGN in TRACE and STP. */
function service(): Files {
  const files = shop();
  delete files['sdd/SRS.md'];
  delete files['sdd/QAS.md'];
  files['sdd/PRD.md'] = files['sdd/PRD.md']
    .replace(VERSION, SERVICE_VERSION)
    .replace(/## 2\. Target group\n\n## 3\. Success criteria \(metrics\)\n\n/, '')
    .replace(/## 5\. User stories[\s\S]*?(?=## 6\.)/, '');
  files['sdd/DESIGN.md'] = files['sdd/DESIGN.md']
    .replace(/### AC-01[\s\S]*?(?=## 3\.)/, '')
    .replace('| D-01 | AC-01 |', '| D-01 | 6.1 |')
    .replace('| DC-01 | AC-01 |', '| DC-01 | 4 |')
    .replace('S-01\n', 'none\n');
  files['sdd/TRACE.md'] = files['sdd/TRACE.md']
    .replace(VERSION, SERVICE_VERSION)
    .replace(/\| Requirement \|[\s\S]*?(?=\n## 2\.)/, '| DESIGN item | Container | Component | Module |\n| --- | --- | --- | --- |\n| DESIGN 6.1 | API | — | `src/orders.py` |\n');
  files['sdd/STP.md'] = files['sdd/STP.md'].replace(/\| (REQ-00[12]|UI-01|QAS-001) \| `.*\n/g, '').replace('| REQ-001 | M-01 |', '| DESIGN 6.1 | M-01 |');
  return files;
}

/** Writes the files into a folder of the tests and gives the findings of its `sdd/` folder. */
function findings(name: string, files: Files): Finding[] {
  const folder = join(root, '.local_assets', 'tests', 'trace', name);
  rmSync(folder, { recursive: true, force: true });
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    writeFileSync(join(folder, path), text);
  }
  return check(join(folder, 'sdd'), templates);
}

function errors(found: Finding[], group?: Group): string[] {
  return found.filter((finding) => finding.kind === 'error' && (group === undefined || finding.group === group)).map((finding) => finding.text);
}

function changed(path: string, change: (text: string) => string): Files {
  const files = shop();
  files[path] = change(files[path]);
  return files;
}

test('a complete project gives no error, and the verify lines', () => {
  const found = findings('valid', shop());
  assert.deepEqual(errors(found), []);
  assert.deepEqual(
    found.map((finding) => finding.text).sort(),
    ['check the effect of C-01 on section 9', 'check the state of the GitHub issue of DESIGN-OI-01'],
  );
});

test('a service SDD gives no error', () => {
  const found = findings('service', service());
  assert.deepEqual(errors(found), []);
  assert.deepEqual(verify(found), ['check the effect of D-01 on section 6.1', 'check the effect of C-01 on section 9', 'check the effect of DC-01 on section 4', 'check the state of the GitHub issue of DESIGN-OI-01', 'the term "order" is not in the text of this document']);
});

test('the templates without the guide blocks have the skeleton of the templates', () => {
  const files: Files = {};
  for (const file of readdirSync(templates)) {
    files[`sdd/${file}`] = readFileSync(join(templates, file), 'utf-8').replace(/<!-- guide -->[\s\S]*?<!-- \/guide -->\n?/g, '');
  }
  delete files['sdd/ADR.md'];
  const found = findings('templates', files);
  assert.deepEqual(errors(found, 'skeleton'), []);
  assert.deepEqual(errors(found).sort(), [
    'the module [path] does not exist',
    'the test path [path] does not exist',
    'the test path [test file] does not exist',
    'the test path [tests folder] does not exist',
  ]);
});

test('skeleton: a guide block, a missing version line and wrong sections are errors', () => {
  const found = findings(
    'skeleton',
    changed('sdd/STP.md', (text) =>
      text
        .replace(`${VERSION}\n`, '<!-- guide -->\nText of the template.\n<!-- /guide -->\n')
        .replace('## Test environment\n', '## Notes\n')
        .replace('## Open issues\n', '## Open issues\n\n## Terms\n\n## 3. Target tests\n'),
    ),
  );
  assert.deepEqual(errors(found, 'skeleton'), [
    `the line "${VERSION}" is missing`,
    'a guide block of the template is in the document',
    'the document has text before its first section; the template has no text there',
    'a guide block of the template is in the document',
    'the template has no section "Notes" at this place',
    'the section "Test environment" of the template is missing',
    'the section "Terms" is not at its place of the template, or it is there two times',
    'the template has no section "3. Target tests" at this place',
  ]);
});

test('skeleton: a document of the variant that is missing is an error', () => {
  const files = shop();
  delete files['sdd/TRACE.md'];
  assert.deepEqual(errors(findings('no-trace', files), 'skeleton'), ['the document is missing']);
});

test('ids: an ID with two definitions and an ID with no definition are errors', () => {
  const found = findings(
    'ids',
    changed('sdd/SRS.md', (text) => text.replace('#### REQ-002 — List', '#### REQ-001 — List').replace('| no PRD entry | REQ-002 |', '| no PRD entry | REQ-009 |')),
  );
  assert.deepEqual(errors(found, 'ids').sort(), [
    'REQ-001 is defined two times',
    'REQ-002 is not defined in SRS.md',
    'REQ-002 is not defined in SRS.md',
    'REQ-002 is not defined in SRS.md',
    'REQ-009 is not defined in SRS.md',
  ]);
});

test('maps: an entry that a map does not name is an error', () => {
  const files = shop();
  files['sdd/SRS.md'] = files['sdd/SRS.md'].replace('| S-01 | REQ-001, UI-01 |\n', '').replace('| D-01 | none |\n', '').replace('| no PRD entry | REQ-002 |', '| no PRD entry | REQ-002, REQ-001 |');
  files['sdd/QAS.md'] = files['sdd/QAS.md'].replace('| C-01 | none |\n', '').replace('| D-01 | QAS-001 |', '| D-01 | none |');
  files['sdd/DESIGN.md'] = files['sdd/DESIGN.md'].replace('| DC-01 | AC-01 |', '| C-01 | 12.4 |').replace('| D-01 | AC-01 |\n', '').replace('- **Scenarios:** QAS-001', '- **Scenarios:** none');
  files['sdd/TRACE.md'] = files['sdd/TRACE.md'].replace('| REQ-002 | API | — | — |\n', '');
  files['sdd/STP.md'] = files['sdd/STP.md'].replace('| REQ-002 | `tests/test_orders.py::test_list` |\n', '').replace('| UI-01 |', '| REQ-001 |').replace('| QAS-001 |', '| REQ-001 |');
  assert.deepEqual(errors(findings('maps', files), 'maps').sort(), [
    'AC-01 names no scenario',
    'C-01 is not in the PRD map of QAS.md',
    'D-01 has no effect: each map that lists it gives "none"',
    'D-01 is not in the PRD map of DESIGN.md',
    'D-01 is not in the PRD map of SRS.md',
    'DC-01 is not in the PRD map of DESIGN.md',
    'QAS-001 is in no row of the PRD map of QAS.md',
    'REQ-002 is not in the table of TRACE.md',
    'S-01 is not in the PRD map of SRS.md',
    'UI-01 is in no row of the PRD map of SRS.md',
    'no architecture choice names QAS-001',
    'no row of STP.md names QAS-001',
    'no row of STP.md names REQ-002',
    'no row of STP.md names UI-01',
    'the PRD map names section 12.4; DESIGN.md has no such section',
  ]);
});

test('paths: a relation with no message and a participant that is no element are errors', () => {
  const found = findings(
    'paths',
    changed('sdd/DESIGN.md', (text) => text.replace('    API->>Database: insert\n', '    API->>Queue: put\n')),
  );
  assert.deepEqual(errors(found, 'paths'), [
    'the relation "api" – "database" has no message in section 7 or 2',
    'the participant "queue" is no element of sections 3 to 5',
  ]);
});

test('files: a module and a test path that do not exist are errors; a test name that is not found is a verify line', () => {
  const files = shop();
  files['sdd/TRACE.md'] = files['sdd/TRACE.md'].replace('src/orders.py', 'src/order.py');
  files['sdd/STP.md'] = files['sdd/STP.md'].replace('tests/test_orders.py::test_save', 'tests/test_order.py::test_save').replaceAll('::test_list', '::test_all');
  const found = findings('files', files);
  assert.deepEqual(errors(found, 'files'), ['the test path tests/test_order.py does not exist', 'the module src/order.py does not exist']);
  assert.equal(found.filter((finding) => finding.kind === 'verify' && finding.text === 'the name of the test test_all is not literal in tests/test_orders.py').length, 1);
});

test('the flowchart reader gives the relations of chains, groups and arrows with a text', () => {
  const chart = flowchart([
    'flowchart TD',
    '    A[One] --> B(Two) -- reads --> C[(Three)]',
    '    A & B -.-> D{{Four}}',
    '    D == writes ==> E["Five<br/>store"]',
    '    E --- F',
    '    class F utility',
  ]);
  assert.deepEqual(
    chart.relations.map((relation) => `${relation.from}>${relation.to}${relation.utility ? '*' : ''}`),
    ['one>two', 'two>three', 'one>four', 'two>four', 'four>five', 'five>f*'],
  );
  assert.deepEqual(chart.elements, ['one', 'two', 'three', 'four', 'five', 'f']);
});

test('the sequence reader gives the messages with the names of the participants', () => {
  const diagram = sequence(['sequenceDiagram', '    participant W as Web app', '    actor User', '    User->>+W: open', '    alt no data', '        W-->>-User: empty', '    end', '    W-)API: event']);
  assert.deepEqual(diagram.messages.map((message) => `${message.from}>${message.to}`), ['user>web app', 'web app>user', 'web app>api']);
  assert.deepEqual(diagram.participants.map((participant) => participant.name), ['web app', 'user', 'api']);
});

test('the exit code is 0 without an error, 1 with an error and 2 without a folder', () => {
  const run = (args: string[]): { status: number | null; output: string } => {
    const result = spawnSync(process.execPath, [join(root, 'src', 'check-trace.ts'), ...args], { encoding: 'utf-8' });
    return { status: result.status, output: result.stdout };
  };
  findings('exit-valid', shop());
  findings('exit-bad', changed('sdd/ADL.md', (text) => text.replace('## Log\n', '')));
  const folder = join(root, '.local_assets', 'tests', 'trace');
  const valid = run([join(folder, 'exit-valid', 'sdd')]);
  assert.equal(valid.status, 0);
  assert.match(valid.output, /sdd: 0 errors \(skeleton 0, ids 0, maps 0, paths 0, files 0\), 2 to verify\n$/);
  const bad = run([join(folder, 'exit-bad', 'sdd')]);
  assert.equal(bad.status, 1);
  assert.match(bad.output, /ADL\.md:\d+: error: the section "Log" of the template is missing\n/);
  assert.equal(run([]).status, 2);
});

function relations(lines: string[]): string[] {
  return flowchart(lines).relations.map((relation) => `${relation.from}>${relation.to}`);
}

test('the flowchart reader reads an arrow text with no space and a text in quotes', () => {
  assert.deepEqual(relations(['flowchart TD', '    A--reads-->B', '    B --two words--> C', '    C -- "a -- b" --> D', '    D -.dots.-> E', '    E ==thick==> F']), [
    'a>b',
    'b>c',
    'c>d',
    'd>e',
    'e>f',
  ]);
  assert.deepEqual(relations(['flowchart TD', '    A --> B --> C', '    C --o D --x E', '    E -.-> F -.-> G', '    G ==> H ==> I']), [
    'a>b',
    'b>c',
    'c>d',
    'd>e',
    'e>f',
    'f>g',
    'g>h',
    'h>i',
  ]);
});

test('the flowchart reader reads a node ID with a hyphen and a node ID that starts with a keyword', () => {
  const chart = flowchart(['flowchart TD', '    web-app[Web app] --> api-1[API]', '    graphql[GraphQL] --> endpoint[End point]', '    subgraph back-end[Back end]', '        api-1', '    end']);
  assert.deepEqual(
    chart.relations.map((relation) => `${relation.from}>${relation.to}`),
    ['web app>api', 'graphql>end point'],
  );
  assert.deepEqual(chart.elements, ['web app', 'api', 'graphql', 'end point', 'back end']);
});

test('the flowchart reader reads arrows with two heads and statements after a semicolon', () => {
  assert.deepEqual(relations(['flowchart TD;', '    A o--o B', '    B x--x C', '    C <--> D; D --> E;', '    E <-- text --> F']), ['a>b', 'b>c', 'c>d', 'd>e', 'e>f']);
});

test('the flowchart reader skips the front matter and gives the parts of each subgraph', () => {
  const chart = flowchart(['---', 'title: Containers', '---', 'flowchart TD', '    U[User] --> W', '    subgraph S[Shop]', '        W[Web app] --> A[API]', '        subgraph B[Back end]', '            A', '        end', '    end']);
  assert.deepEqual(chart.elements, ['user', 'web app', 'shop', 'api', 'back end']);
  assert.deepEqual([...chart.parts.entries()], [
    ['shop', ['web app', 'api', 'back end']],
    ['back end', ['api']],
  ]);
});

test('the sequence reader reads statements after a semicolon', () => {
  const diagram = sequence(['sequenceDiagram', '    A->>B: one; B->>C: two']);
  assert.deepEqual(diagram.messages.map((message) => `${message.from}>${message.to}`), ['a>b', 'b>c']);
});

test('paths: a diagram that starts with front matter or with a directive is read', () => {
  const found = findings(
    'paths-front',
    changed('sdd/DESIGN.md', (text) =>
      text
        .replace('flowchart TD\n    U[User] -->|HTTPS| A', '%%{init: {"theme": "base"}}%%\nflowchart TD\n    U[User] -->|HTTPS| A\n    A -->|SMTP| E[Email]')
        .replace('sequenceDiagram\n', '---\ntitle: Order\n---\nsequenceDiagram\n'),
    ),
  );
  assert.deepEqual(errors(found, 'paths'), ['the relation "api" – "email" has no message in section 7 or 2']);
});

test('paths: a message of an element inside a subgraph counts for the subgraph', () => {
  const found = findings(
    'paths-boundary',
    changed('sdd/DESIGN.md', (text) => text.replace('    U->>Shop: order\n', '')),
  );
  assert.deepEqual(errors(found, 'paths'), []);
  const none = findings(
    'paths-boundary-none',
    changed('sdd/DESIGN.md', (text) => text.replace('    U->>Shop: order\n', '').replace('    U->>API: POST /orders\n', '').replace('    API-->>U: 201\n', '')),
  );
  assert.deepEqual(errors(none, 'paths'), [
    'the relation "user" – "shop" has no message in section 7 or 2',
    'the relation "user" – "api" has no message in section 7 or 2',
  ]);
});

test('ids: a colon after the ID of a definition is accepted', () => {
  const files = shop();
  files['sdd/PRD.md'] = files['sdd/PRD.md'].replace('- **D-01** — Low', '- **D-01:** Low').replace('### S-01 — Order', '### S-01: Order');
  assert.deepEqual(errors(findings('ids-colon', files)), []);
});

test('maps: a requirement that no row of STP names is an error at its definition', () => {
  const found = findings(
    'maps-stp',
    changed('sdd/STP.md', (text) => text.replace('| REQ-002 | `tests/test_orders.py::test_list` |\n', '')),
  );
  const finding = found.find((item) => item.kind === 'error');
  assert.equal(finding?.text, 'no row of STP.md names REQ-002');
  assert.match(finding.file, /SRS\.md$/);
  assert.equal(finding.line, 17);
});

test('files: a path from the root of the repository, a folder as a test path and a test name with spaces and a suite', () => {
  const files: Files = { '.git': 'gitdir: none\n', 'app/tests/orders.test.ts': "describe('orders', () => {\n  test('an order is saved', () => {});\n});\n" };
  for (const [path, text] of Object.entries(shop())) files[`app/${path}`] = text;
  files['app/sdd/TRACE.md'] = files['app/sdd/TRACE.md'].replace('src/orders.py', 'app/src/orders.py');
  files['app/sdd/STP.md'] = files['app/sdd/STP.md']
    .replace('tests/test_orders.py::test_save', 'app/tests/test_orders.py::test_save[first]')
    .replaceAll('tests/test_orders.py::test_list', 'tests/orders.test.ts::orders / an order is saved')
    .replace('tests/test_orders.py::test_fast', 'tests::test_fast')
    .replace('| REQ-001 | M-01 |', '| REQ-001 | M-01, `tests/orders.test.ts::orders / an order is lost` |');
  const folder = join(root, '.local_assets', 'tests', 'trace', 'files-root');
  findings('files-root', files);
  const found = check(join(folder, 'app', 'sdd'), templates);
  assert.deepEqual(errors(found), []);
  assert.deepEqual(
    found.filter((finding) => finding.group === 'files' && /the test/.test(finding.text)).map((finding) => finding.text),
    ['the name of the test orders / an order is lost is not literal in tests/orders.test.ts'],
  );
});

test('a project with Windows line ends, a design file and an ADR gives the same findings', () => {
  const files = shop();
  files['sdd/DESIGN.md'] = files['sdd/DESIGN.md'].replace(
    '## 5. Components (C4 level 3)\n',
    '## 5. Components (C4 level 3)\n\n### 5.1 API\n\nSee [API](design/api.md).\n',
  ).replace('    API->>Database: insert\n', '    API->>Router: route\n    Router->>Database: insert\n');
  files['sdd/design/api.md'] = '# API\n\n```mermaid\nflowchart TD\n    subgraph A[API]\n        R[Router] --> O[Orders]\n    end\n    O -->|SQL| D[(Database)]\n```\n\nThe router obeys AC-02.\n';
  files['sdd/adr/ADR-20260101-cache.md'] = '# ADR-20260101-cache — Cache\n\n- SDD template version: 2\n\n## Context\n';
  for (const path of Object.keys(files)) files[path] = files[path].replaceAll('\n', '\r\n');
  const found = findings('windows', files);
  assert.deepEqual(errors(found), ['AC-02 is not defined in DESIGN.md']);
  assert.equal(found.filter((finding) => finding.kind === 'verify').length, 2);
});

test('an empty document and an empty folder give errors and no exception', () => {
  const files: Files = {};
  for (const name of ['PRD', 'SRS', 'QAS', 'DESIGN', 'TRACE', 'STP', 'STR', 'ADL']) files[`sdd/${name}.md`] = '';
  assert.ok(errors(findings('empty-documents', files), 'skeleton').length > 8);
  assert.deepEqual(
    errors(findings('empty-folder', { 'sdd/notes.txt': '' })),
    ['the document is missing', 'the document is missing', 'the document is missing', 'the document is missing', 'the document is missing', 'the document is missing', 'the document is missing'],
  );
});

function verifies(found: Finding[]): string[] {
  return found.filter((finding) => finding.kind === 'verify').map((finding) => finding.text);
}

test('skeleton: a test report without the version line is a verify line, and its sections are not checked', () => {
  const files = shop();
  files['sdd/STR.md'] = '# System Test Report (STR) — Shop\n\n## Results of the run\n\nTests passed: 3\n';
  const found = findings('str-old', files);
  assert.deepEqual(errors(found), []);
  assert.ok(verifies(found).includes(`the report has no line "${VERSION}": it has an older form until the next test run`));
  files['sdd/STR.md'] = `# System Test Report (STR) — Shop\n\n${VERSION}\n\n## Results of the run\n`;
  assert.ok(errors(findings('str-new', files), 'skeleton').length > 0);
});

test('skeleton: text before the first section is an error if the template has none there', () => {
  const found = findings(
    'preamble',
    changed('sdd/STP.md', (text) => text.replace('## Terms\n', 'The tests use fakes.\n\n## Terms\n')),
  );
  assert.deepEqual(errors(found, 'skeleton'), ['the document has text before its first section; the template has no text there']);
  const srs = findings(
    'preamble-srs',
    changed('sdd/SRS.md', (text) => text.replace('## Terms\n', 'The shop sells products.\n\n---\n\n## Terms\n')),
  );
  assert.deepEqual(errors(srs, 'skeleton'), ['the document has text before its first section; the template has no text there']);
});

test('ids: a reference to a later document is an error', () => {
  const files = shop();
  files['sdd/PRD.md'] = files['sdd/PRD.md'].replace('so that I get it.', 'so that I get it (REQ-001).');
  files['sdd/SRS.md'] = files['sdd/SRS.md'].replace('the system shall save it.', 'the system shall save it, see [the API](DESIGN.md#6-interfaces) and QAS-001.');
  files['sdd/QAS.md'] = files['sdd/QAS.md'].replace('- **Response measure:** 1 s', '- **Response measure:** 1 s for the list of REQ-002');
  files['sdd/DESIGN.md'] = files['sdd/DESIGN.md'].replace('## 9. Deployment\n', '## 9. Deployment\n\nThe test phases are in [STP](./STP.md). M-01 checks the deployment.\n');
  files['sdd/STP.md'] = files['sdd/STP.md'].replace('The tests use no test double.', 'The tests use no test double, see [TRACE](TRACE.md).');
  assert.deepEqual(errors(findings('later', files), 'ids').sort(), [
    'DESIGN.md has a link to STP.md, a document that is not before it',
    'DESIGN.md names M-01 of STP.md, a document that is not before it',
    'PRD.md names REQ-001 of SRS.md, a document that is not before it',
    'QAS.md names REQ-002 of SRS.md, a document that is not before it',
    'SRS.md has a link to DESIGN.md, a document that is not before it',
    'SRS.md names QAS-001 of QAS.md, a document that is not before it',
    'STP.md has a link to TRACE.md, a document that is not before it',
  ]);
});

test('ids: QAS can refer to SRS for a default value, only in its section of the default values', () => {
  const allowed = findings(
    'qas-value',
    changed('sdd/QAS.md', (text) => text.replace('## Default values\n', '## Default values\n\nLIST_MAX is in [SRS](SRS.md).\n')),
  );
  assert.deepEqual(errors(allowed), []);
  const refused = findings(
    'qas-link',
    changed('sdd/QAS.md', (text) => text.replace('- **Quality attribute:** Performance', '- **Quality attribute:** Performance, see [SRS](SRS.md)')),
  );
  assert.deepEqual(errors(refused), ['QAS.md has a link to SRS.md, a document that is not before it']);
});

test('maps: a row of STP can name a section of DESIGN; a section that does not exist is an error', () => {
  const found = findings(
    'stp-section',
    changed('sdd/STP.md', (text) => text.replace('| DESIGN 6.1 |', '| DESIGN 9 | `tests/test_orders.py::test_list` |\n| DESIGN 8.4 |')),
  );
  assert.deepEqual(errors(found), ['a row names section 8.4 of DESIGN.md; DESIGN.md has no such section']);
});

test('maps: a test can be in more than one row of STP, and an item can have more than one row', () => {
  const files = changed('sdd/STP.md', (text) => text.replace('| QAS-001 | `tests/test_orders.py::test_fast` |', '| QAS-001 | `tests/test_orders.py::test_list`, `tests/test_orders.py::test_fast` |\n| REQ-001 | `tests/test_orders.py::test_fast` |'));
  assert.deepEqual(errors(findings('stp-shared', files)), []);
});

test('paths: a relation between two nodes of the class external needs no message', () => {
  const found = findings(
    'paths-external',
    changed('sdd/DESIGN.md', (text) =>
      text.replace('    U[User<br/><i>person</i>] -->|uses, HTTPS| S[Shop<br/><i>this system</i>]\n', '    U[User<br/><i>person</i>] -->|uses, HTTPS| S[Shop<br/><i>this system</i>]\n    I[Init system]:::external -->|runs| P[Package tool]:::external\n    S -->|asks| I\n'),
    ),
  );
  assert.deepEqual(errors(found, 'paths'), ['the relation "shop" – "init system" has no message in section 7 or 2']);
});

test('a key flow can name an operation of section 6.1', () => {
  const found = findings(
    'flow-operation',
    changed('sdd/DESIGN.md', (text) => text.replace('- **Story, requirements or operations:** S-01', '- **Story, requirements or operations:** `POST /orders`')),
  );
  assert.deepEqual(errors(found), []);
});

test('maps: the path of TRACE ends at the module; a cell after it is an error', () => {
  const found = findings(
    'trace-column',
    changed('sdd/TRACE.md', (text) => text.replace('| `src/orders.py` |', '| `src/orders.py` | `OrderService` |')),
  );
  assert.deepEqual(errors(found), ['TRACE.md has no column after the module']);
});

test('maps: the container and the component of a row of TRACE are in DESIGN', () => {
  const files = shop();
  files['sdd/DESIGN.md'] = files['sdd/DESIGN.md']
    .replace('## 5. Components (C4 level 3)\n', '## 4a\n\n## 5. Components (C4 level 3)\n\n### 5.1 API\n\n```mermaid\nflowchart TD\n    R[Router:] --> O[Order service<br/><i>Python</i>]\n```\n\n- **Config:** reads the settings.\n')
    .replace('## 4a\n\n', '- **Worker:** runs the jobs.\n\n')
    .replace('### 6.1 Container interfaces\n', '### 6.1 Container interfaces\n\n### 6.2 Component interfaces\n\n| Component | Interface | Used by |\n| --- | --- | --- |\n| Store | Saves the orders. | Router |\n');
  files['sdd/TRACE.md'] = files['sdd/TRACE.md']
    .replace('| REQ-001 | API | — |', '| REQ-001 | api | router |')
    .replace('| REQ-002 | API | — |', '| REQ-002 | Worker | Config |')
    .replace('| UI-01 | API | — |', '| UI-01 | Database | Store |\n| REQ-001 | Shop | Order service |\n| REQ-002 | Queue | — |\n| UI-01 | API | Cache |\n| REQ-001 | Router | Worker |');
  assert.deepEqual(errors(findings('trace-places', files)), [
    'the container Queue of TRACE.md is not in sections 3 and 4 of DESIGN.md',
    'the component Cache of TRACE.md is not in section 5 and not in section 6.2 of DESIGN.md',
    'the container Router of TRACE.md is not in sections 3 and 4 of DESIGN.md',
    'the component Worker of TRACE.md is not in section 5 and not in section 6.2 of DESIGN.md',
  ]);
});

test('the name of an element has no punctuation at its end', () => {
  const chart = flowchart(['flowchart TD', '    A[Vault tool:] --> B["Key-value source:<br/>a plugin"]']);
  assert.deepEqual(chart.elements, ['vault tool', 'key-value source']);
  const diagram = sequence(['sequenceDiagram', '    participant K as Key-value source', '    Vault tool->>K: read']);
  assert.deepEqual(diagram.messages.map((message) => `${message.from}>${message.to}`), ['vault tool>key-value source']);
});

test('skeleton: a comment and a horizontal rule before the first section are no text', () => {
  const files = shop();
  files['sdd/PRD.md'] = files['sdd/PRD.md'].replace('## Terms\n', '<!--\nA note of two lines.\n-->\n\n## Terms\n');
  files['sdd/STP.md'] = files['sdd/STP.md'].replace('## Terms\n', '---\n\n## Terms\n');
  files['sdd/DESIGN.md'] = files['sdd/DESIGN.md'].replace('## Terms\n', '<!-- a note -->\n\n* * *\n\n## Terms\n');
  for (const path of Object.keys(files)) files[path] = files[path].replaceAll('\n', '\r\n');
  assert.deepEqual(errors(findings('preamble-no-text', files)), []);
  const after = findings(
    'preamble-after-comment',
    changed('sdd/PRD.md', (text) => text.replace('## Terms\n', '<!--\nA note.\n-->\nThe goal is a shop.\n\n## Terms\n')),
  );
  assert.deepEqual(errors(after), ['the document has text before its first section; the template has no text there']);
});

test('ids: an ID in a path, in the target of a link or in a longer word is no reference', () => {
  const found = findings(
    'ids-in-paths',
    changed('sdd/DESIGN.md', (text) =>
      text.replace(
        '## 9. Deployment\n',
        '## 9. Deployment\n\nThe package has `tests/M-01/data.json` and `src/STP-OI-07/a.py`. The key is X_M-02 or M-03_X. See [the data](../tests/M-04/readme.md) and `GET /items/M-05`.\n',
      ),
    ),
  );
  assert.deepEqual(errors(found), []);
  const span = findings(
    'ids-in-span',
    changed('sdd/DESIGN.md', (text) => text.replace('## 9. Deployment\n', '## 9. Deployment\n\nThe test `M-01` checks the path `a/b`.\n')),
  );
  assert.deepEqual(errors(span), ['DESIGN.md names M-01 of STP.md, a document that is not before it']);
});

test('the flowchart reader keeps the full label of each node shape', () => {
  const shapes: [string, string][] = [
    ['[(', ')]'],
    ['[[', ']]'],
    ['((', '))'],
    ['(((', ')))'],
    ['([', '])'],
    ['(', ')'],
    ['{', '}'],
    ['{{', '}}'],
    ['>', ']'],
    ['[/', '/]'],
    ['[/', '\\]'],
    ['[\\', '/]'],
    ['[\\', '\\]'],
  ];
  const labels: string[] = ['text', '/run/credentials of the unit', 'run/credentials/', '/run/', '\\run', 'run\\', '\\run\\', '/run\\', '\\run/', '/', '//x//', '"/run/x/"', '"a [b] (c)"'];
  for (const [open, close] of shapes) {
    for (const label of labels) {
      const node = `R${open}${label}${close}`;
      const chart = flowchart(['flowchart TD', `    ${node} --> B[x]`]);
      assert.deepEqual(chart.elements, [label.replaceAll('"', ''), 'x'], node);
      assert.deepEqual(chart.relations.map((relation) => `${relation.from}>${relation.to}`), [`${label.replaceAll('"', '')}>x`], node);
    }
  }
  const square: [string, string][] = [
    ['[text]', 'text'],
    ['[run/credentials/]', 'run/credentials/'],
    ['[run\\]', 'run\\'],
    ['[a/b\\c]', 'a/b\\c'],
    ['["/run/x/"]', '/run/x/'],
    ['["\\run\\"]', '\\run\\'],
    ['[/run/]', 'run'],
    ['[\\run\\]', 'run'],
    ['[/run\\]', 'run'],
    ['[\\run/]', 'run'],
    ['[//x//]', '/x/'],
  ];
  for (const [shape, name] of square) assert.deepEqual(flowchart(['flowchart TD', `    R${shape}`]).elements, [name], shape);
});

test('paths: a participant matches a data store whose label starts with a slash', () => {
  const files = shop();
  files['sdd/DESIGN.md'] = files['sdd/DESIGN.md'].replace('D[(Database)]', 'D[(/run/orders of the shop)]').replace('API->>Database: insert', 'API->>/run/orders of the shop: insert');
  assert.ok(files['sdd/DESIGN.md'].includes('D[(/run/orders of the shop)]') && files['sdd/DESIGN.md'].includes('API->>/run/orders of the shop: insert'));
  assert.deepEqual(errors(findings('slash', files)), []);
});

function verify(found: Finding[]): string[] {
  return found.filter((finding) => finding.kind === 'verify').map((finding) => finding.text);
}

test('skeleton: a document without the section of the terms is an error', () => {
  const found = findings('terms-missing', changed('sdd/SRS.md', (text) => text.replace('## Terms\n\nNone.\n\n', '')));
  assert.deepEqual(errors(found, 'skeleton'), ['the section "Terms" of the template is missing']);
});

function aboutTerms(texts: string[]): string[] {
  return texts.filter((text) => text.includes('the term'));
}

test('ids: a term with a definition in two documents is an error that names the first document', () => {
  const again = '* **order** — A list of products.\n- **Basket:** The products before the order.';
  const files = changed('sdd/QAS.md', (text) => text.replace('## Terms\n\nNone.', `## Terms\n\n${again}`).replace('Performance', 'Performance of the basket'));
  files['sdd/STP.md'] = files['sdd/STP.md'].replace('## Terms\n\nNone.', '## Terms\n\n- **Basket:** The products.').replace('The tests use no test double.', 'The tests use no test double for the basket.');
  const found = findings('terms-twice', files);
  assert.deepEqual(aboutTerms(errors(found, 'ids')), ['the term "order" has its definition in PRD.md', 'the term "basket" has its definition in QAS.md']);
  assert.deepEqual(aboutTerms(verify(found)), []);
});

test('ids: an entry with two names defines the two names, and one use of one name is a use of the entry', () => {
  const files = changed('sdd/SRS.md', (text) => text.replace('## Terms\n\nNone.', '## Terms\n\n- **Basket / Cart:** The products before the order.\n- **Client / Buyer:** The user.').replace('shall save it', 'shall save the basket'));
  files['sdd/DESIGN.md'] = files['sdd/DESIGN.md'].replace('## Terms\n\nNone.', '## Terms\n\n- **Cart:** The products.\n- **buyer**: The user.').replace('One process', 'One process for each cart of a buyer');
  const found = findings('terms-names', files);
  assert.deepEqual(aboutTerms(errors(found, 'ids')), ['the term "cart" has its definition in SRS.md', 'the term "buyer" has its definition in SRS.md']);
  assert.deepEqual(aboutTerms(verify(found)), ['the term "client / buyer" is not in the text of this document']);
});

test('ids: a comma in the name of a term makes no second name', () => {
  const files = changed('sdd/SRS.md', (text) => text.replace('## Terms\n\nNone.', '## Terms\n\n- **Mail, chat and files:** The sources of the shop.').replace('shall save it', 'shall save it for mail, chat and files'));
  files['sdd/DESIGN.md'] = files['sdd/DESIGN.md'].replace('## Terms\n\nNone.', '## Terms\n\n- **Mail:** A message.').replace('One process', 'One process for each mail');
  const found = findings('terms-comma', files);
  assert.deepEqual(aboutTerms(errors(found, 'ids')), []);
  assert.deepEqual(aboutTerms(verify(found)), []);
});

test('ids: a term that its document does not use is a verify line', () => {
  const list = '- **Basket:** The products before the order.\n- **Voucher:** A code that\n  lowers the price of a basket.\n- **Depot** — The place of the products.';
  const found = findings('terms-unused', changed('sdd/QAS.md', (text) => text.replace('## Terms\n\nNone.', `## Terms\n\n${list}`).replace('Performance |', 'Performance with two `Vouchers` |')));
  assert.deepEqual(errors(found), []);
  assert.deepEqual(aboutTerms(verify(found)), ['the term "depot" is not in the text of this document']);
});

test('ids: a use of a term in a file of the design folder is a use in DESIGN', () => {
  const files = changed('sdd/DESIGN.md', (text) => text.replace('## Terms\n\nNone.', '## Terms\n\n- **Basket:** The products before the order.'));
  assert.deepEqual(aboutTerms(verify(findings('terms-design-unused', files))), ['the term "basket" is not in the text of this document']);
  files['sdd/design/api.md'] = '# API\n\nThe API keeps one basket for each user.\n';
  assert.deepEqual(aboutTerms(verify(findings('terms-design-folder', files))), []);
});

test('a table in the section of the test environment is no table of tests', () => {
  const table = '| Sample | Source |\n| --- | --- |\n| car_noise.wav | Own recording |\n| car_noise.wav | Second row |\n\n';
  const found = findings('test-environment', changed('sdd/STP.md', (text) => text.replace('The tests use no test double.\n\n', `The tests use no test double.\n\n${table}`)));
  assert.deepEqual(errors(found), []);
  assert.ok(!verify(found).some((text) => text.includes('car_noise')));
  const items = '| Item | Tests |\n| --- | --- |\n| Fake shop | `tests/fake_shop.py` |\n\n';
  const fakes = findings('test-environment-items', changed('sdd/STP.md', (text) => text.replace('The tests use no test double.\n\n', `The tests use a fake.\n\n${items}`)));
  assert.deepEqual(errors(fakes), []);
});

test('paths: a dotted arrow is a dependency: it is no relation that needs a message', () => {
  const chart = flowchart(['flowchart TD', 'A[API] -.->|implements| C[Contract]', 'A -. uses .-> D[Schema]', 'A --> B[Base]']);
  assert.deepEqual(
    chart.relations.map((relation) => [relation.to, relation.dependency]),
    [['contract', true], ['schema', true], ['base', false]],
  );
  const found = findings('dependency', changed('sdd/DESIGN.md', (text) => text.replace('        A --> L[Logger]:::utility', '        A --> L[Logger]:::utility\n        A -.->|implements| C[Contract]')));
  assert.deepEqual(errors(found), []);
});

test('ids: an ID of an other project has the name of the project and a colon before it', () => {
  const found = findings('foreign-id', changed('sdd/SRS.md', (text) => text.replace('the system shall save it.', 'the system shall save it, as gustav_voice_code:REQ-169 and `other-shop:QAS-777` say.')));
  assert.deepEqual(errors(found), []);
});

test('a requirement that is not implemented has the ID of an open issue as its module', () => {
  const found = findings(
    'not-implemented',
    changed('sdd/TRACE.md', (text) => text.replace('| REQ-002 | API | — | — |', '| REQ-002 | API | — | TRACE-OI-01 |').replace('## 2. Open issues\n', '## 2. Open issues\n\n- **TRACE-OI-01** — The list is not written.\n')),
  );
  assert.deepEqual(errors(found), []);
  assert.ok(verify(found).includes('REQ-002 is not implemented: TRACE-OI-01'));
});

test('a line "Not implemented" in DESIGN is an error', () => {
  const found = findings(
    'design-not-implemented-line',
    changed('sdd/DESIGN.md', (text) => text.replace('- **Story, requirements or operations:** S-01\n', '- **Story, requirements or operations:** S-01\n- **Not implemented:** DESIGN-OI-01\n')),
  );
  assert.deepEqual(errors(found), ['DESIGN does not state what is implemented: remove the line "Not implemented"']);
  assert.deepEqual(verify(found).filter((text) => text.includes('not implemented')), []);
  const block = findings(
    'design-not-implemented-code',
    changed('sdd/DESIGN.md', (text) => text.replace('## 8. Data model\n', '## 8. Data model\n\n```text\n- **Not implemented:** DESIGN-OI-01\n```\n')),
  );
  assert.deepEqual(errors(block), []);
});

test('an open issue of DESIGN about a missing implementation gives a verify line', () => {
  const line = (id: string): string => `check that ${id} is no missing implementation: an open issue of DESIGN is a part with no design, or a design that needs an update`;
  const entries = [
    '- **DESIGN-OI-02** — The export is not implemented.',
    '- **DESIGN-OI-03** — The repository has no code.',
    '- **DESIGN-OI-04** — The retry of the export is not designed.',
    '- **DESIGN-OI-05** — Not known: the provider that implements the export. No test is written.',
    '- **DESIGN-OI-06** — No key flow of the export is implemented.',
  ];
  const found = findings(
    'design-open-issue-implementation',
    Object.assign(
      changed('sdd/DESIGN.md', (text) => text.replace('- **DESIGN-OI-01** — #12\n', `- **DESIGN-OI-01** — #12\n${entries.join('\n')}\n`)),
      { 'sdd/TRACE.md': shop()['sdd/TRACE.md'].replace('## 2. Open issues\n', '## 2. Open issues\n\n- **TRACE-OI-01** — The export is not implemented.\n') },
    ),
  );
  assert.deepEqual(errors(found), []);
  assert.deepEqual(verify(found).filter((text) => text.includes('missing implementation')), [line('DESIGN-OI-02'), line('DESIGN-OI-03'), line('DESIGN-OI-06')]);
});

test('a key flow without a sequence diagram or a state diagram gives a verify line', () => {
  const none = findings(
    'flow-no-diagram',
    changed('sdd/DESIGN.md', (text) => text.replace('## 8. Data model', '### KF-02 — Steps\n\n- **Story, requirements or operations:** none\n\n1. The user sends an order.\n\n## 8. Data model')),
  );
  assert.ok(verify(none).includes('KF-02 has no sequence diagram and no state diagram'));
  const other = findings(
    'flow-other-diagram',
    changed('sdd/DESIGN.md', (text) => text.replace('## 8. Data model', '### KF-02 — Release\n\n- **Story, requirements or operations:** none\n\n```mermaid\nflowchart TD\n    X[Tag] --> Y[Image]\n```\n\n## 8. Data model')),
  );
  assert.ok(verify(other).includes('KF-02 has no sequence diagram and no state diagram'));
  const mixed = findings(
    'flow-mixed-diagrams',
    changed('sdd/DESIGN.md', (text) => text.replace('## 8. Data model', '```mermaid\nflowchart TD\n    X[Tag] --> Y[Image]\n```\n\n## 8. Data model')),
  );
  assert.ok(verify(mixed).includes('KF-01 has a diagram that is no sequence diagram and no state diagram'));
  assert.ok(!verify(findings('flow-valid', shop())).some((text) => text.startsWith('KF-01 has')));
});

test('an item of a key flow that DESIGN does not name gives a verify line', () => {
  const flow = findings('flow-name', changed('sdd/DESIGN.md', (text) => text.replace('- **Story, requirements or operations:** S-01', '- **Story, requirements or operations:** `DELETE /orders`')));
  assert.ok(verify(flow).includes('KF-01 names "DELETE /orders": it is no ID, no section and no name of sections 3 to 6 of DESIGN.md'));
});

test('paths: a dot in the text of a solid arrow makes no dotted arrow', () => {
  const chart = flowchart(['flowchart TD', 'A -->|uses v1.-.x| B', 'A -- "a -. b" --> C', 'A --> B -.-> D', 'A & B -.-> E', 'A <-.-> F', 'A -..-> G', 'A -.- H']);
  assert.deepEqual(
    chart.relations.map((relation) => [relation.from, relation.to, relation.dependency]),
    [['a', 'b', false], ['a', 'c', false], ['a', 'b', false], ['b', 'd', true], ['a', 'e', true], ['b', 'e', true], ['a', 'f', true], ['a', 'g', true], ['a', 'h', true]],
  );
});

test('ids: an ID of an other project is not read next to an own ID, in a code span and in a table cell', () => {
  const found = findings(
    'foreign-id-forms',
    changed('sdd/SRS.md', (text) => text.replace('| no PRD entry | REQ-002 |', '| no PRD entry | REQ-002, `other-shop:REQ-777`, gustav_voice_code:REQ-169 |')),
  );
  assert.deepEqual(errors(found), []);
  const own = findings('foreign-id-own', changed('sdd/SRS.md', (text) => text.replace('| no PRD entry | REQ-002 |', '| no PRD entry | REQ-002, other-shop:REQ-777, REQ-778 |')));
  assert.deepEqual(errors(own, 'ids'), ['REQ-778 is not defined in SRS.md']);
});

/** The design of the shop with numbered subsections in sections 6.1 and 8, and named topics in 6.1.1. */
function detailed(files: Files): Files {
  files['sdd/DESIGN.md'] = files['sdd/DESIGN.md']
    .replace('### 6.1 Container interfaces\n', '### 6.1 Container interfaces\n\n#### 6.1.1 Order API\n\n**Heartbeat.** The API sends a line each second.\n\n- **Errors:** Each error has a code.\n\n##### Limits of the body\n\nThe body has a maximum size.\n')
    .replace('## 8. Data model\n', '## 8. Data model\n\n### 8.1 State\n\n### 8.2 Messages\n');
  return files;
}

test('the forms of an item of a row of STP: an ID, a section of DESIGN, and a section with a topic', () => {
  const rows = '| DESIGN 6.1.1 | `tests/test_orders.py::test_save` |\n| DESIGN 6.1.1: heartbeat | `tests/test_orders.py::test_list` |\n| DESIGN 6.1.1: Errors | `tests/test_orders.py` |\n| `DESIGN 6.1.1: limits of the body` | `tests` |\n| DESIGN 8.1 | STP-OI-01 |\n| DESIGN 8.2: [topic] | `tests/test_orders.py` |\n';
  const files = detailed(changed('sdd/STP.md', (text) => text.replace('| DESIGN 6.1 | `tests/test_orders.py` |\n', rows).replace('## Open issues\n', '## Open issues\n\n- **STP-OI-01** — The test of the state is not written.\n')));
  const found = findings('item-forms', files);
  assert.deepEqual(errors(found), []);
  assert.deepEqual(verify(found).filter((text) => text.includes('topic') || text.includes('names section')), []);
});

test('maps: an item of STP of an other form, an item of an other section and a row with no test are errors', () => {
  const rows = '| Order cache | `tests/test_orders.py` |\n| `POST /orders` | `tests/test_orders.py` |\n| DESIGN 5 | `tests/test_orders.py` |\n| S-01 | `tests/test_orders.py` |\n| DESIGN 6.1 | none |\n| [item] | `tests/test_orders.py` |\n';
  const found = findings('item-bad', changed('sdd/STP.md', (text) => text.replace('| DESIGN 6.1 | `tests/test_orders.py` |\n', rows)));
  const ending = 'is no requirement, no UI entry, no scenario and no item of section 6, 8 or 9 of DESIGN.md';
  assert.deepEqual(errors(found), [
    `the item "Order cache" ${ending}`,
    `the item "POST /orders" ${ending}`,
    `the item "DESIGN 5" ${ending}`,
    `the item "S-01" ${ending}`,
    'the row of DESIGN 6.1 names no test and no open issue',
  ]);
});

test('maps: a topic that its section of DESIGN does not name gives a verify line', () => {
  const files = detailed(changed('sdd/STP.md', (text) => text.replace('| DESIGN 6.1 | `tests/test_orders.py` |\n', '| DESIGN 6.1.1: Retries | `tests/test_orders.py` |\n| DESIGN 8.1 | `tests` |\n| DESIGN 8.2 | `tests` |\n')));
  const found = findings('item-topic', files);
  assert.deepEqual(errors(found), []);
  assert.deepEqual(verify(found).filter((text) => text.includes('topic')), ['check the topic "Retries" of the row: section 6.1.1 of DESIGN.md gives no such name']);
});

test('maps: a numbered subsection of sections 6.1, 6.2 and 8 of DESIGN that no row of STP names gives a verify line', () => {
  const none = findings('subsection-none', detailed(shop()));
  assert.deepEqual(errors(none), []);
  assert.deepEqual(verify(none).filter((text) => text.includes('names section')), ['no row of STP.md names section 6.1.1', 'no row of STP.md names section 8.1', 'no row of STP.md names section 8.2']);
  const part = findings('subsection-topic', detailed(changed('sdd/STP.md', (text) => text.replace('| DESIGN 6.1 |', '| DESIGN 8.1 | `tests` |\n| DESIGN 8.2: Frames | `tests` |\n| DESIGN 6.1.1: Heartbeat |'))));
  assert.deepEqual(verify(part).filter((text) => text.includes('names section')), []);
  const holder = findings('subsection-holder', detailed(changed('sdd/STP.md', (text) => text.replace('| DESIGN 6.1 |', '| DESIGN 8 | `tests` |\n| DESIGN 6.1 |'))));
  assert.deepEqual(verify(holder).filter((text) => text.includes('names section')), ['no row of STP.md names section 6.1.1', 'no row of STP.md names section 8.1', 'no row of STP.md names section 8.2']);
  const other = findings('subsection-other', detailed(changed('sdd/STP.md', (text) => text.replace('| DESIGN 6.1 |', '| DESIGN 8.2 |'))));
  assert.deepEqual(verify(other).filter((text) => text.includes('names section')), ['no row of STP.md names section 6.1.1', 'no row of STP.md names section 8.1']);
});

test('maps: a section 6.1, 6.2 or 8 of DESIGN with content and with no numbered subsection needs a row of STP', () => {
  const lines = (found: Finding[]): string[] => verify(found).filter((text) => text.includes('names section'));
  const data = (text: string): Files => changed('sdd/DESIGN.md', (design) => design.replace('## 8. Data model\n', `## 8. Data model\n\n${text}\n`));
  const content = findings('section-content', data('One table of orders.'));
  assert.deepEqual(errors(content), []);
  assert.deepEqual(lines(content), ['no row of STP.md names section 8']);
  assert.match(content.find((finding) => finding.text.endsWith('names section 8'))?.file ?? '', /DESIGN\.md$/);
  assert.deepEqual(lines(findings('section-none', data('None.'))), []);
  const row = data('One table of orders.');
  row['sdd/STP.md'] = row['sdd/STP.md'].replace('| DESIGN 6.1 |', '| DESIGN 8 | `tests` |\n| DESIGN 6.1 |');
  assert.deepEqual(lines(findings('section-row', row)), []);
  const nested = (rows: string): Files => {
    const files = detailed(changed('sdd/STP.md', (text) => text.replace('| DESIGN 6.1 |', `${rows}| DESIGN 6.1.1 |`)));
    files['sdd/DESIGN.md'] = files['sdd/DESIGN.md'].replace('### 8.2 Messages\n', '### 8.2 Messages\n\n#### 8.2.1 Frames\n');
    return files;
  };
  assert.deepEqual(lines(findings('section-part', nested('| DESIGN 8.1 | `tests` |\n| DESIGN 8.2.1 | `tests` |\n'))), []);
  assert.deepEqual(lines(findings('section-whole', nested('| DESIGN 8.1 | `tests` |\n| DESIGN 8.2 | `tests` |\n'))), ['no row of STP.md names section 8.2.1']);
  const interfaces = findings('section-interfaces', changed('sdd/STP.md', (text) => text.replace('| DESIGN 6.1 | `tests/test_orders.py` |\n', '')));
  assert.deepEqual(lines(interfaces), ['no row of STP.md names section 6.1']);
  const trace = service();
  trace['sdd/DESIGN.md'] = trace['sdd/DESIGN.md'].replace('## 8. Data model\n', '## 8. Data model\n\nOne table of orders.\n').replace('## 9. Deployment\n', '## 9. Deployment\n\nOne host.\n');
  assert.deepEqual(lines(findings('section-service', trace)), ['no row of TRACE.md names section 8', 'no row of STP.md names section 8']);
});

test('maps: an item of section 9 of DESIGN needs no row of STP, and can have one', () => {
  const deployed = (rows: string): Files => {
    const files = changed('sdd/STP.md', (text) => text.replace('| DESIGN 6.1 |', `${rows}| DESIGN 6.1 |`));
    files['sdd/DESIGN.md'] = files['sdd/DESIGN.md'].replace('## 9. Deployment\n', '## 9. Deployment\n\n### 9.1 Host\n\n**Folders.** The host has one data folder.\n\n**Release.** A tag makes a release.\n\n### 9.2 Libraries\n\nThe API uses one library.\n');
    return files;
  };
  const lines = (found: Finding[]): string[] => verify(found).filter((text) => text.includes('no row of STP.md'));
  const none = findings('deployment-none', deployed(''));
  assert.deepEqual(errors(none), []);
  assert.deepEqual(lines(none), []);
  const topic = findings('deployment-topic', deployed('| DESIGN 9.1: Folders | `tests` |\n'));
  assert.deepEqual(errors(topic), []);
  assert.deepEqual(lines(topic), []);
});

/** The shop with a table of three components in section 6.2. The last two rows have the same first cell. */
function components(rows: string): Files {
  const files = changed('sdd/STP.md', (text) => text.replace('| DESIGN 6.1 | `tests/test_orders.py` |\n', `| DESIGN 6.1 | \`tests/test_orders.py\` |\n${rows}`));
  files['sdd/DESIGN.md'] = files['sdd/DESIGN.md'].replace(
    '## 7. Key flows\n',
    '### 6.2 Component interfaces\n\n| Component | Interface | Used by |\n| --- | --- | --- |\n| Order service | Saves the orders. | Router |\n| Path guard (`peercred-rpc`) | Checks a path. | Router |\n| `Clock` | Gives the time. | Router |\n| `Clock` | Gives the date. | Router |\n| [component] | [short description] | [user] |\n\n## 7. Key flows\n',
  );
  return files;
}

function about(found: Finding[], word: string): string[] {
  return verify(found).filter((text) => text.includes(word));
}

test('maps: a row of a table of section 6.1 or 6.2 of DESIGN is an item of STP, with its first cell as the name', () => {
  const found = findings('row-forms', components('| DESIGN 6.2: order service. | `tests` |\n| DESIGN 6.2: `Path guard` | `tests` |\n| DESIGN 6.2: Clock | `tests` |\n'));
  assert.deepEqual(errors(found), []);
  assert.deepEqual(about(found, 'topic'), []);
  assert.deepEqual(about(found, 'names the row'), []);
  const full = findings('row-parentheses', components('| DESIGN 6.2: Order service | `tests` |\n| DESIGN 6.2: Path guard (`peercred-rpc`) | `tests` |\n| DESIGN 6.2: Clock (the time) | `tests` |\n'));
  assert.deepEqual(about(full, 'topic'), []);
  assert.deepEqual(about(full, 'names the row'), []);
  const other = findings('row-other', components('| DESIGN 6.2: Order cache | `tests` |\n| DESIGN 8: Order service | `tests` |\n'));
  assert.deepEqual(errors(other), []);
  assert.deepEqual(about(other, 'check the topic'), [
    'check the topic "Order cache" of the row: section 6.2 of DESIGN.md gives no such name',
    'check the topic "Order service" of the row: section 8 of DESIGN.md gives no such name',
  ]);
});

test('maps: a row of a table of section 6.1 or 6.2 of DESIGN that no row of STP names gives a verify line', () => {
  const whole = findings('row-whole', components('| DESIGN 6.2 | `tests` |\n'));
  assert.deepEqual(errors(whole), []);
  assert.deepEqual(about(whole, 'names the row'), [
    'no row of STP.md names the row "Order service" of section 6.2',
    'no row of STP.md names the row "Path guard (peercred-rpc)" of section 6.2',
    'no row of STP.md names the row "Clock" of section 6.2',
  ]);
  assert.match(whole.find((finding) => finding.text.includes('"Clock"'))?.file ?? '', /DESIGN\.md$/);
  const part = findings('row-part', components('| DESIGN 6.2 | `tests` |\n| DESIGN 6.2: Path guard | `tests` |\n'));
  assert.deepEqual(about(part, 'names the row'), ['no row of STP.md names the row "Order service" of section 6.2', 'no row of STP.md names the row "Clock" of section 6.2']);
  // The table of section 6.1 has one row: the row for the section is sufficient.
  assert.deepEqual(about(findings('row-one', shop()), 'names the row'), []);
  const none = findings('row-none', changed('sdd/STP.md', (text) => text.replace('| DESIGN 6.1 | `tests/test_orders.py` |\n', '')));
  assert.deepEqual(about(none, 'names the row'), ['no row of STP.md names the row "API" of section 6.1']);
});

test('maps: a table below a topic or in a numbered subsection gives no row items to the section', () => {
  const files = detailed(changed('sdd/STP.md', (text) => text.replace('| DESIGN 6.1 |', '| DESIGN 6.1.1 | `tests` |\n| DESIGN 6.1.1: ok | `tests` |\n| DESIGN 6.1 |')));
  files['sdd/DESIGN.md'] = files['sdd/DESIGN.md']
    .replace('**Heartbeat.**', '| Part | Interface |\n| --- | --- |\n| `ok` | No error. |\n| `full` | No space. |\n\n**Heartbeat.**')
    .replace('- **Errors:** Each error has a code.\n', '- **Errors:** Each error has a code.\n\n| Part | Interface |\n| --- | --- |\n| `E1` | First. |\n| `E2` | Second. |\n');
  const found = findings('row-places', files);
  assert.deepEqual(errors(found), []);
  assert.deepEqual(about(found, 'check the topic'), []);
  assert.deepEqual(about(found, 'names the row'), ['no row of STP.md names the row "full" of section 6.1.1']);
});

/** The shop with a table of two rows in section 6.1.1, before the first topic. */
function withTable(header: string, rows: string): Files {
  const files = detailed(changed('sdd/STP.md', (text) => text.replace('| DESIGN 6.1 |', `| DESIGN 6.1.1 | \`tests\` |\n${rows}| DESIGN 6.1 |`)));
  files['sdd/DESIGN.md'] = files['sdd/DESIGN.md'].replace('**Heartbeat.**', `| ${header} | Description |\n| --- | --- |\n| \`first\` | One. |\n| \`second\` | Two. |\n\n**Heartbeat.**`);
  return files;
}

test('maps: a table row is an item only if the first column of the table has the header of a structural element', () => {
  for (const [index, header] of ['Container', 'Component', 'Port', 'Part', '`component`', '**PORT**'].entries()) {
    const found = findings(`row-header-${index}`, withTable(header, ''));
    assert.deepEqual(errors(found), []);
    assert.deepEqual(about(found, 'names the row'), ['no row of STP.md names the row "first" of section 6.1.1', 'no row of STP.md names the row "second" of section 6.1.1'], header);
    assert.deepEqual(about(findings(`row-header-named-${index}`, withTable(header, '| DESIGN 6.1.1: first | `tests` |\n| DESIGN 6.1.1: second | `tests` |\n')), 'the row'), [], header);
  }
  const others = ['Operation', 'Function', 'Function (table 2)', 'Field', 'Message', 'Event', 'State', 'Component operation', 'Interface', 'Item'];
  for (const [index, header] of others.entries()) {
    const found = findings(`row-no-header-${index}`, withTable(header, ''));
    assert.deepEqual(errors(found), []);
    assert.deepEqual(about(found, 'names the row'), [], header);
    const named = findings(`row-no-header-named-${index}`, withTable(header, '| DESIGN 6.1.1: first | `tests` |\n'));
    assert.deepEqual(errors(named), []);
    assert.deepEqual(about(named, 'the row'), ['check the topic "first" of the row: section 6.1.1 of DESIGN.md gives no such name'], header);
  }
});

test('maps: a service SDD needs the rows of the tables of sections 6.1 and 6.2 in TRACE too', () => {
  const files = service();
  files['sdd/DESIGN.md'] = files['sdd/DESIGN.md'].replace('| API | `POST /orders` | Saves an order. |\n', '| API | `POST /orders` | Saves an order. |\n| Worker | `run` | Runs a job. |\n');
  const found = findings('row-service', files);
  assert.deepEqual(errors(found), []);
  assert.deepEqual(about(found, 'names the row'), [
    'no row of TRACE.md names the row "API" of section 6.1',
    'no row of STP.md names the row "API" of section 6.1',
    'no row of TRACE.md names the row "Worker" of section 6.1',
    'no row of STP.md names the row "Worker" of section 6.1',
  ]);
  files['sdd/TRACE.md'] = files['sdd/TRACE.md'].replace('| DESIGN 6.1 | API | — | `src/orders.py` |', '| DESIGN 6.1: API | API | — | `src/orders.py` |\n| DESIGN 6.1: Worker | API | — | — |');
  const named = findings('row-service-trace', files);
  assert.deepEqual(errors(named), []);
  assert.deepEqual(about(named, 'names the row'), ['no row of STP.md names the row "API" of section 6.1', 'no row of STP.md names the row "Worker" of section 6.1']);
});

test('maps: a section with a topic in STP gives a verify line for each of its topics that no row of STP names', () => {
  const stp = (rows: string): Files => detailed(changed('sdd/STP.md', (text) => text.replace('| DESIGN 6.1 |', `${rows}| DESIGN 8.1 | \`tests\` |\n| DESIGN 8.2 | \`tests\` |\n| DESIGN 6.1 |`)));
  const whole = findings('topic-whole', stp('| DESIGN 6.1.1 | `tests` |\n'));
  assert.deepEqual(errors(whole), []);
  assert.deepEqual(about(whole, 'names the topic'), []);
  const one = findings('topic-one', stp('| DESIGN 6.1.1 | `tests` |\n| DESIGN 6.1.1: heartbeat | `tests` |\n'));
  assert.deepEqual(errors(one), []);
  assert.deepEqual(about(one, 'names the topic'), ['no row of STP.md names the topic "Errors" of section 6.1.1', 'no row of STP.md names the topic "Limits of the body" of section 6.1.1']);
  assert.match(one.find((finding) => finding.text.includes('"Errors"'))?.file ?? '', /DESIGN\.md$/);
  const all = findings('topic-all', stp('| DESIGN 6.1.1: Heartbeat | `tests` |\n| DESIGN 6.1.1: Errors | `tests` |\n| DESIGN 6.1.1: Limits of the body | `tests` |\n'));
  assert.deepEqual(about(all, 'names the topic'), []);
  // A topic of a numbered subsection is no topic of the section that holds the subsection.
  const holder = findings('topic-holder', stp('| DESIGN 6.1: Heartbeat | `tests` |\n| DESIGN 6.1.1 | `tests` |\n'));
  assert.deepEqual(about(holder, 'names the topic'), []);
  const data = stp('| DESIGN 6.1.1 | `tests` |\n| DESIGN 8.1: Orders | `tests` |\n');
  data['sdd/DESIGN.md'] = data['sdd/DESIGN.md'].replace('### 8.1 State\n', '### 8.1 State\n\n**Orders.** One row for each order.\n\n**Users.** One row for each user.\n');
  assert.deepEqual(about(findings('topic-data', data), 'names the topic'), ['no row of STP.md names the topic "Users" of section 8.1']);
  const trace = detailed(service());
  trace['sdd/TRACE.md'] = trace['sdd/TRACE.md'].replace('| DESIGN 6.1 | API |', '| DESIGN 6.1.1: Heartbeat | API |');
  assert.deepEqual(about(findings('topic-trace', trace), 'names the topic'), []);
});

test('maps: the topic "Known limits" that no row of STP names gives no verify line', () => {
  const stp = (rows: string): Files => {
    const files = detailed(changed('sdd/STP.md', (text) => text.replace('| DESIGN 6.1 |', `${rows}| DESIGN 6.1 |`)));
    files['sdd/DESIGN.md'] = files['sdd/DESIGN.md'].replace('##### Limits of the body\n', '**Known limits.** The API has no paging.\n\n- **Known limits of the client:** None.\n\n##### Limits of the body\n');
    return files;
  };
  const found = findings('topic-known-limits', stp('| DESIGN 6.1.1: Heartbeat | `tests` |\n| DESIGN 6.1.1: Errors | `tests` |\n'));
  assert.deepEqual(errors(found), []);
  assert.deepEqual(about(found, 'names the topic'), [
    'no row of STP.md names the topic "Known limits of the client" of section 6.1.1',
    'no row of STP.md names the topic "Limits of the body" of section 6.1.1',
  ]);
  // A row can name the topic. It does not make the other topics of the section necessary.
  const named = findings('topic-known-limits-named', stp('| DESIGN 6.1.1 | `tests` |\n| DESIGN 6.1.1: known limits | `tests` |\n'));
  assert.deepEqual(errors(named), []);
  assert.deepEqual(about(named, 'topic'), []);
});

test('maps: a table of a procedure section that has no column "Item" is no table of items', () => {
  const marks = '| Mark | The test needs |\n| --- | --- |\n| `target` | The target machine. |\n\n| Item | Tests |';
  const found = findings('other-table', changed('sdd/STP.md', (text) => text.replace('| Item | Tests |', marks)));
  assert.deepEqual(errors(found), []);
});

test('ids: a heading of STP defines a manual test; a row with a manual test that has no heading is an error', () => {
  const found = findings('manual-id', changed('sdd/STP.md', (text) => text.replace('| REQ-001 | M-01 |', '| REQ-001 | M-01, M-02 |')));
  assert.deepEqual(errors(found), ['M-02 is not defined in STP.md']);
});

test('files: a test folder that does not exist is an error; each path gives one finding', () => {
  const rows = '| DESIGN 6.1 | `tests/api`, `tests/test_orders.py` |\n| DESIGN 9 | `tests/api` |\n';
  const found = findings('test-folder', changed('sdd/STP.md', (text) => text.replace('| DESIGN 6.1 | `tests/test_orders.py` |\n', rows)));
  assert.deepEqual(errors(found), ['the test path tests/api does not exist']);
});

test('maps: a driver with "none" in each map is an error; a constraint with "none" in each map is a verify line', () => {
  const none = 'each map that lists it gives "none"';
  const files = shop();
  files['sdd/QAS.md'] = files['sdd/QAS.md'].replace('| D-01 | QAS-001 |', '| D-01 | none |\n| D-02 | QAS-001 |');
  files['sdd/PRD.md'] = files['sdd/PRD.md'].replace('- **D-01** — Low cost of operation\n', '- **D-01** — Low cost of operation\n- **D-02** — A fast list\n- **D-03** — A date\n');
  files['sdd/SRS.md'] = files['sdd/SRS.md'].replace('| D-01 | none |', '| D-01 | none |\n| D-02 | none |\n| D-03 | none |');
  files['sdd/DESIGN.md'] = files['sdd/DESIGN.md'].replace('| D-01 | AC-01 |', '| D-01 | none |\n| D-02 | none |').replace('| C-01 | 9 |', '| C-01 | none |').replace('| DC-01 | AC-01 |', '| DC-01 | — |');
  const found = findings('no-effect', files);
  assert.deepEqual(errors(found), [
    'D-03 is not in the PRD map of DESIGN.md',
    `D-01 has no effect: ${none}`,
    `D-03 has no effect: ${none}`,
    'D-03 is not in the PRD map of QAS.md',
  ]);
  assert.match(found.find((finding) => finding.text.startsWith('D-01 has no effect'))?.file ?? '', /PRD\.md$/);
  assert.deepEqual(verify(found).filter((text) => text.includes(none)), [`check DC-01: ${none}`, `check C-01: ${none}`]);
  const service_ = service();
  service_['sdd/DESIGN.md'] = service_['sdd/DESIGN.md'].replace('| D-01 | 6.1 |', '| D-01 | none |');
  assert.deepEqual(errors(findings('no-effect-service', service_)), [`D-01 has no effect: ${none}`]);
});

test('maps: a row of the PRD map of QAS for a story is an error', () => {
  const found = findings('qas-story', changed('sdd/QAS.md', (text) => text.replace('| C-01 | none |', '| C-01 | none |\n| S-01 | QAS-001 |')));
  assert.deepEqual(errors(found), ['the PRD map of QAS.md has a row for S-01: a scenario relates to a driver or a constraint']);
});

test('the version line gives the variant: a service SDD has no SRS, and a full SDD has one', () => {
  const withSrs = service();
  withSrs['sdd/SRS.md'] = shop()['sdd/SRS.md'].replace(/\| S-01 \|.*\n/, '').replace('| no PRD entry | REQ-002 |', '| no PRD entry | REQ-001, REQ-002, UI-01 |');
  const found = findings('service-srs', withSrs);
  assert.ok(errors(found, 'skeleton').includes('a service SDD has no SRS.md'));
  const noSrs = service();
  noSrs['sdd/PRD.md'] = noSrs['sdd/PRD.md'].replace(SERVICE_VERSION, VERSION);
  assert.deepEqual(errors(findings('full-no-srs', noSrs), 'skeleton'), [
    'the section "2. Target group" of the template is missing',
    'the section "3. Success criteria (metrics)" of the template is missing',
    'the section "5. User stories" of the template is missing',
    'the document is missing',
    'the document is missing',
    `the line "${VERSION}" is missing`,
  ]);
  const plain = service();
  plain['sdd/TRACE.md'] = plain['sdd/TRACE.md'].replace(SERVICE_VERSION, VERSION);
  assert.deepEqual(errors(findings('service-trace-version', plain)), [`the line "${SERVICE_VERSION}" is missing`]);
  const full = changed('sdd/TRACE.md', (text) => text.replace(VERSION, SERVICE_VERSION));
  assert.deepEqual(errors(findings('full-trace-version', full)), [`the line "${VERSION}" is missing`]);
  const noTrace = service();
  delete noTrace['sdd/TRACE.md'];
  assert.deepEqual(errors(findings('service-no-trace', noTrace)), ['the document is missing']);
});

test('maps: TRACE of a service SDD names the items of sections 6.1, 6.2 and 8 of DESIGN', () => {
  const found = findings('service-trace', detailed(service()));
  assert.deepEqual(errors(found), []);
  assert.deepEqual(verify(found).filter((text) => text.includes('names section')), [
    'no row of TRACE.md names section 6.1.1',
    'no row of STP.md names section 6.1.1',
    'no row of TRACE.md names section 8.1',
    'no row of STP.md names section 8.1',
    'no row of TRACE.md names section 8.2',
    'no row of STP.md names section 8.2',
  ]);
  const rows = detailed(service());
  rows['sdd/TRACE.md'] = rows['sdd/TRACE.md'].replace('| DESIGN 6.1 | API | — | `src/orders.py` |', '| DESIGN 6.1.1: Heartbeat | API | — | `src/orders.py` |\n| DESIGN 8.1 | API | — | — |\n| DESIGN 8.7 | API | — | — |\n| DESIGN 9 | API | — | — |\n| Orders | API | — | — |\n| DESIGN 8.2: Frames | API | — | TRACE-OI-01 |')
    .replace('## 2. Open issues\n', '## 2. Open issues\n\n- **TRACE-OI-01** — The frames are not written.\n');
  const bad = findings('service-trace-rows', rows);
  const ending = 'of TRACE.md is no item of section 6 or 8 of DESIGN.md';
  assert.deepEqual(errors(bad), ['a row names section 8.7 of DESIGN.md; DESIGN.md has no such section', `the item "DESIGN 9" ${ending}`, `the item "Orders" ${ending}`]);
  assert.deepEqual(verify(bad).filter((text) => text.includes('TRACE') || text.includes('topic')), [
    'check the topic "Frames" of the row: section 8.2 of DESIGN.md gives no such name',
    'DESIGN 8.2: Frames is not implemented: TRACE-OI-01',
  ]);
});

test('a statement about a log line in SRS or DESIGN gives a verify line, but not in a section about the log', () => {
  const files = changed('sdd/SRS.md', (text) =>
    text.replace('the system shall save it.', 'the system shall save it and logs a WARNING.\n\nThe system writes an ERROR for a bad order. It logs `order_saved`.'),
  );
  files['sdd/DESIGN.md'] = files['sdd/DESIGN.md'].replace(
    '## 6. Interfaces\n',
    '## 6. Interfaces\n\nThe API refuses the order with the level `warning`.\n\n```text\nthe API logs a WARNING\n```\n\n#### Audit log\n\nThe API logs an INFO line for each order.\n',
  );
  const found = findings('log-statements', files);
  assert.deepEqual(errors(found), []);
  const lines = found.filter((finding) => finding.text.startsWith('a statement about a log line'));
  assert.deepEqual(
    lines.map((finding) => finding.file.split('/').at(-1)),
    ['DESIGN.md', 'SRS.md', 'SRS.md'],
  );
});

test('a word about an error or a log that states no log line gives no verify line', () => {
  const found = findings(
    'log-words',
    changed('sdd/SRS.md', (text) => text.replace('the system shall save it.', 'the system shall save it. An error of the store gives the answer 500. The user reads the log of the orders. The menu writes `local.yaml`.')),
  );
  assert.ok(!verify(found).some((text) => text.startsWith('a statement about a log line')));
});

test('a link to an SDD document of an other project and a section number of it give verify lines', () => {
  const found = findings(
    'other-design',
    changed('sdd/DESIGN.md', (text) =>
      text.replace(
        '## 6. Interfaces\n',
        '## 6. Interfaces\n\nThe API uses the store (design of the Order Store, section 6.1.2). See [the design](https://github.com/example/order_store/blob/main/sdd/DESIGN.md) and ../order_store/sdd/DESIGN.md.\n\nThe value is in section 8 and in the agent API of order_store. See [the decisions](ADL.md).\n',
      ),
    ),
  );
  assert.deepEqual(errors(found), []);
  assert.deepEqual(
    verify(found).filter((text) => text.includes('other project')),
    [
      'a link to an SDD document of an other project: name the project and its interface, operation or value in words',
      'a section number of a document of an other project: name the interface, the operation or the value in words',
    ],
  );
});

function logLines(found: Finding[]): number[] {
  return found.filter((finding) => finding.text.startsWith('a statement about a log line')).map((finding) => finding.line);
}

test('a level in a sentence without the word "logs" gives a verify line', () => {
  const text: string[] = [
    'A bad order gives a WARNING.',
    'The system logs a warning for a bad order.',
    'The system drops the order and logs it at INFO.',
    'The system drops the order with a DEBUG line.',
    'The system saves the order and logs an error.',
  ];
  const files = changed('sdd/SRS.md', (srs) => srs.replace('the system shall save it.', `the system shall save it.\n\n${text.join('\n\n')}`));
  assert.equal(logLines(findings('log-levels', files)).length, text.length);
});

test('a log as a thing, a configuration value and a level of an other kind give no verify line', () => {
  const text: string[] = [
    'The provider detects no link at the level of the workspace.',
    'The log `orders.log` holds each order. A log `audit` is in the folder of the logs `store`.',
    'The user logs in with `name`. The key `log_level` selects the lines.',
    'The catalog `main` lists the products. The values are `ERROR`, `WARNING`, `INFO` and `DEBUG`.',
    'The level of the log is LOG_LEVEL (INFO).',
    'The system shows the error of the store and a warning to the user.',
    '| Name | Default |\n| --- | --- |\n| LOG_LEVEL | INFO |',
  ];
  const files = changed('sdd/SRS.md', (srs) => srs.replace('the system shall save it.', `the system shall save it.\n\n${text.join('\n\n')}`));
  assert.deepEqual(logLines(findings('log-things', files)), []);
});

test('a section about a login is no section about the log', () => {
  const files = changed('sdd/DESIGN.md', (design) => design.replace('## 7. Key flows\n', '#### Log in\n\nThe API logs a WARNING for a bad password.\n\n## 7. Key flows\n'));
  assert.equal(logLines(findings('log-in-section', files)).length, 1);
});

test('a section number after a name of the project itself gives no verify line', () => {
  const found = findings(
    'own-sections',
    changed('sdd/DESIGN.md', (design) =>
      design.replace(
        '## 6. Interfaces\n',
        '## 6. Interfaces\n\nSee the operations of the API, section 6.1, and the state of the Order, section 8. See section 6.1 of this document, DESIGN 8.3 and sections 3 and 4.\n\nThe store is the Order Store (API of the Order Store, sections 6.1 and 6.2).\n',
      ),
    ),
  );
  assert.deepEqual(errors(found), []);
  assert.equal(found.filter((finding) => finding.text.startsWith('a section number of a document of an other project')).length, 1);
});

const DEPENDENCIES = '## 9. Deployment\n\n| Dependency | Container | Use |\n| --- | --- | --- |\n| `peercred-rpc` | API | RPC server |\n| shop-tools-extra (library `shop_tools`) | API | Reports |\n';

test('maps: a module of TRACE can name a library that section 9 of DESIGN names', () => {
  const files = shop();
  files['sdd/DESIGN.md'] = files['sdd/DESIGN.md'].replace('## 9. Deployment\n', DEPENDENCIES);
  files['sdd/TRACE.md'] = files['sdd/TRACE.md']
    .replace('| REQ-002 | API | — | — |', '| REQ-002 | API | — | library peercred-rpc |')
    .replace('| UI-01 | API | — | — |', '| UI-01 | API | — | library `PeerCred-RPC` |\n| REQ-001 | API | — | `library shop_tools` |');
  assert.deepEqual(errors(findings('trace-library', files)), []);
});

test('maps: a library of TRACE that section 9 of DESIGN does not name as a word is an error', () => {
  const files = shop();
  files['sdd/DESIGN.md'] = files['sdd/DESIGN.md'].replace('## 9. Deployment\n', DEPENDENCIES);
  files['sdd/TRACE.md'] = files['sdd/TRACE.md']
    .replace('| REQ-002 | API | — | — |', '| REQ-002 | API | — | library `requests` |')
    .replace(
      '| UI-01 | API | — | — |',
      '| UI-01 | API | — | library shop-tools |\n| UI-01 | API | — | library tools |\n| UI-01 | API | — | library shop.tools |\n| UI-01 | API | — | library Logger |\n| REQ-001 | API | — | library |',
    );
  assert.deepEqual(errors(findings('trace-library-missing', files)), [
    'the library requests of TRACE.md is not in section 9 of DESIGN.md',
    'the library shop-tools of TRACE.md is not in section 9 of DESIGN.md',
    'the library tools of TRACE.md is not in section 9 of DESIGN.md',
    'the library shop.tools of TRACE.md is not in section 9 of DESIGN.md',
    'the library Logger of TRACE.md is not in section 9 of DESIGN.md',
    'the module library does not exist',
  ]);
  const none = changed('sdd/TRACE.md', (text) => text.replace('| REQ-002 | API | — | — |', '| REQ-002 | API | — | library peercred-rpc |'));
  assert.deepEqual(errors(findings('trace-library-no-section', none)), ['the library peercred-rpc of TRACE.md is not in section 9 of DESIGN.md']);
});

test('maps: a row of TRACE with the container "host" has no component and a path that exists as its module', () => {
  const files = shop();
  files['scripts/install.sh'] = '#!/bin/sh\n';
  files['sdd/TRACE.md'] = files['sdd/TRACE.md']
    .replace('| REQ-002 | API | — | — |', '| REQ-002 | host | — | `scripts/install.sh` |')
    .replace('| UI-01 | API | — | — |', '| UI-01 | `Host` | — | `scripts` |');
  assert.deepEqual(errors(findings('trace-host', files)), []);
});

test('maps: a row of TRACE with the container "host" and a component, no path or a path that does not exist is an error', () => {
  const files = shop();
  files['scripts/install.sh'] = '#!/bin/sh\n';
  files['sdd/DESIGN.md'] = files['sdd/DESIGN.md'].replace('## 9. Deployment\n', DEPENDENCIES);
  files['sdd/TRACE.md'] = files['sdd/TRACE.md']
    .replace('| REQ-002 | API | — | — |', '| REQ-002 | host | Installer | `scripts/install.sh` |\n| REQ-002 | host | — | — |')
    .replace('| UI-01 | API | — | — |', '| UI-01 | host | — | `scripts/remove.sh` |\n| UI-01 | host | — | library peercred-rpc |');
  assert.deepEqual(errors(findings('trace-host-wrong', files)), [
    'a row of TRACE.md with the container host has no component: Installer',
    'a row of TRACE.md with the container host needs a path as its module',
    'the module scripts/remove.sh does not exist',
    'a row of TRACE.md with the container host needs a path as its module',
  ]);
});

test('maps: a container of DESIGN with the name "Host" is a container', () => {
  const files = shop();
  files['sdd/DESIGN.md'] = files['sdd/DESIGN.md'].replace('A[API] -->|SQL| D[(Database)]', 'A[API] -->|SQL| D[(Database)]\n        H[Host] -.-> A');
  files['sdd/TRACE.md'] = files['sdd/TRACE.md'].replace('| REQ-002 | API | — | — |', '| REQ-002 | Host | — | — |');
  assert.deepEqual(errors(findings('trace-host-container', files)), []);
});
