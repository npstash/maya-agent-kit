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

/** The files of a small project in the full variant, without a defect. The key is the path in the project. */
function shop(): Files {
  return {
    'src/orders.py': 'class OrderService: ...\n',
    'tests/test_orders.py': 'def test_save(): ...\ndef test_list(): ...\ndef test_fast(): ...\n',
    'sdd/PRD.md': `# Product Requirements Document (PRD) — Shop

${VERSION}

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

## 1. Orders

#### REQ-001 — Save an order

When the user sends an order, the system shall save it.

#### REQ-002 — List the orders

The system shall list the orders.

## User interface

### UI-01 — Orders

- **Purpose:** The user sees the orders.

## Story map

| Story | Requirements |
| --- | --- |
| S-01 | REQ-001, UI-01 |
| no story | REQ-002 |

## Open issues

## Default values
`,
    'sdd/QAS.md': `# Quality Attribute Scenarios (QAS) — Shop

${VERSION}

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
| S-01 | QAS-001 |
| D-01 | none |
| C-01 | none |

## Open issues

## Default values
`,
    'sdd/DESIGN.md': `# Design — Shop

${VERSION}

## 1. Constraints

### 1.1 Design constraints

- **DC-01** — One process

### 1.2 Constraint map

| Constraint | DESIGN items |
| --- | --- |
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

## 7. Key flows

### KF-01 — Order

- **Story or requirements:** S-01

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

## 1. Requirements

| Requirement | Container | Component | Module | Interface or class |
| --- | --- | --- | --- | --- |
| REQ-001 | API | — | \`src/orders.py\` | \`OrderService\` |
| REQ-002 | API | — | — | — |
| UI-01 | API | — | — | — |

## 2. Open issues
`,
    'sdd/STP.md': `# Software Test Plan (STP) — Shop

${VERSION}

## 1. Unit tests

| Test | Description | Verifies |
| --- | --- | --- |
| \`tests/test_orders.py::test_save\` | Saves an order. | REQ-001 |
| \`tests/test_orders.py::test_list\` | Lists the orders. | REQ-002 |

## 2. Component tests

## 3. Functional tests

## 4. Integration tests

## 5. QAS tests

| Test | Description | QAS |
| --- | --- | --- |
| \`tests/test_orders.py::test_fast\` | Measures the time of the list. | QAS-001 |

## 6. Manual tests

| Test | Description | Requirement or QAS |
| --- | --- | --- |
| M-01 | Preconditions: none. 1. Send an order. Expected: it is in the list. | REQ-001 |

## 7. Other tests

## 8. Open issues
`,
    'sdd/ADL.md': `# Architecture Decision Log (ADL)

${VERSION}

## Log
`,
  };
}

/** The shop as a service: no SRS, no QAS, no TRACE, and the short form of PRD. */
function service(): Files {
  const files = shop();
  delete files['sdd/SRS.md'];
  delete files['sdd/QAS.md'];
  delete files['sdd/TRACE.md'];
  files['sdd/PRD.md'] = files['sdd/PRD.md']
    .replace(/## 2\. Target group\n\n## 3\. Success criteria \(metrics\)\n\n/, '')
    .replace(/## 5\. User stories[\s\S]*?(?=## 6\.)/, '');
  files['sdd/DESIGN.md'] = files['sdd/DESIGN.md']
    .replace(/### AC-01[\s\S]*?(?=## 3\.)/, '')
    .replace('| DC-01 | AC-01 |', '| DC-01 | none |')
    .replace('S-01\n', 'none\n');
  files['sdd/STP.md'] = files['sdd/STP.md'].replace(/REQ-00[12]|QAS-001/g, '`POST /orders`');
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
    ['check that OrderService holds REQ-001', 'check that section 9 obeys C-01', 'check the state of the GitHub issue of DESIGN-OI-01'],
  );
});

test('a project of the service variant gives no error', () => {
  assert.deepEqual(errors(findings('service', service())), []);
});

test('the templates without the guide blocks have the skeleton of the templates', () => {
  const files: Files = {};
  for (const file of readdirSync(templates)) {
    files[`sdd/${file}`] = readFileSync(join(templates, file), 'utf-8').replace(/<!-- guide -->[\s\S]*?<!-- \/guide -->\n?/g, '');
  }
  delete files['sdd/ADR.md'];
  assert.deepEqual(errors(findings('templates', files), 'skeleton'), []);
});

test('skeleton: a guide block, a missing version line and wrong sections are errors', () => {
  const found = findings(
    'skeleton',
    changed('sdd/STP.md', (text) =>
      text
        .replace(`${VERSION}\n`, '<!-- guide -->\nText of the template.\n<!-- /guide -->\n')
        .replace('## 2. Component tests\n', '## Notes\n')
        .replace('## 7. Other tests\n\n## 8. Open issues\n', '## 8. Open issues\n\n## 7. Other tests\n'),
    ),
  );
  assert.deepEqual(errors(found, 'skeleton'), [
    `the line "${VERSION}" is missing`,
    'a guide block of the template is in the document',
    'a guide block of the template is in the document',
    'the template has no section "Notes" at this place',
    'the section "2. Component tests" of the template is missing',
    'the section "7. Other tests" of the template is missing',
    'the section "7. Other tests" is not at its place of the template, or it is there two times',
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
    changed('sdd/SRS.md', (text) => text.replace('#### REQ-002 — List', '#### REQ-001 — List').replace('| no story | REQ-002 |', '| no story | REQ-009 |')),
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
  files['sdd/SRS.md'] = files['sdd/SRS.md'].replace('| S-01 | REQ-001, UI-01 |\n', '').replace('| no story | REQ-002 |', '| no story | REQ-002, REQ-001 |');
  files['sdd/QAS.md'] = files['sdd/QAS.md'].replace('| D-01 | none |\n', '').replace('| S-01 | QAS-001 |', '| S-01 | none |');
  files['sdd/DESIGN.md'] = files['sdd/DESIGN.md'].replace('| DC-01 | AC-01 |', '| C-01 | 12.4 |').replace('- **Scenarios:** QAS-001', '- **Scenarios:** none');
  files['sdd/TRACE.md'] = files['sdd/TRACE.md'].replace('| REQ-002 | API | — | — | — |\n', '');
  files['sdd/STP.md'] = files['sdd/STP.md'].replace('Lists the orders. | REQ-002 |', 'Lists the orders. | internal |').replace('| QAS-001 |', '| REQ-001 |');
  assert.deepEqual(errors(findings('maps', files), 'maps').sort(), [
    'AC-01 names no scenario',
    'D-01 is not in the PRD map',
    'DC-01 is not in the constraint map',
    'QAS-001 is in no row of the PRD map',
    'REQ-002 is not in the table of TRACE.md',
    'S-01 is not in the story map',
    'UI-01 is in no row of the story map of SRS.md',
    'no architecture choice names QAS-001',
    'no row names QAS-001',
    'no row names REQ-002',
    'the constraint map names section 12.4; DESIGN.md has no such section',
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

test('files: a module and a test file that do not exist are errors; a test name that is not found is a verify line', () => {
  const files = shop();
  files['sdd/TRACE.md'] = files['sdd/TRACE.md'].replace('src/orders.py', 'src/order.py');
  files['sdd/STP.md'] = files['sdd/STP.md'].replace('tests/test_orders.py::test_save', 'tests/test_order.py::test_save').replace('::test_list', '::test_all');
  const found = findings('files', files);
  assert.deepEqual(errors(found, 'files'), ['the test file tests/test_order.py does not exist', 'the module src/order.py does not exist']);
  assert.ok(found.some((finding) => finding.kind === 'verify' && finding.text === 'the tool did not find the test test_all in tests/test_orders.py'));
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
  assert.match(valid.output, /sdd: 0 errors \(skeleton 0, ids 0, maps 0, paths 0, files 0\), 3 to verify\n$/);
  const bad = run([join(folder, 'exit-bad', 'sdd')]);
  assert.equal(bad.status, 1);
  assert.match(bad.output, /ADL\.md:\d+: error: the section "Log" of the template is missing\n/);
  assert.equal(run([]).status, 2);
});
