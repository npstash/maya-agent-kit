// Checks the trace between the SDD documents of one project.
//   node check-trace.ts SDD_FOLDER
// It prints one line for each finding: `file:line: error: text` or `file:line: verify: text`.
// An error is a defect that the check proves. A verify line names an item that a person or an agent must check.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { elementName, flowchart, sequence, typeLine } from './sdd-diagrams.ts';
import type { Doc, Heading, Range, Row } from './sdd-text.ts';
import { headings, idsIn, owner, parse, plain, range, read, referredIds, rows, sectionOf } from './sdd-text.ts';

export type Group = 'skeleton' | 'ids' | 'maps' | 'paths' | 'files';
const GROUPS: Group[] = ['skeleton', 'ids', 'maps', 'paths', 'files'];

export interface Finding {
  file: string;
  line: number;
  kind: 'error' | 'verify';
  group: Group;
  text: string;
}

interface Definition {
  doc: Doc;
  line: number;
}

interface Project {
  sdd: string;
  /** The documents by their name, e.g. `SRS`. */
  docs: Map<string, Doc>;
  /** `DESIGN.md` and the files of `design/`. */
  design: Doc[];
  adrs: Doc[];
  /** The project has no `SRS.md`. */
  service: boolean;
  defined: Map<string, Definition>;
  found: Finding[];
}

const DOCUMENTS: string[] = ['PRD', 'SRS', 'QAS', 'DESIGN', 'TRACE', 'STP', 'STR', 'ADL'];
const REQUIRED_FULL: string[] = ['PRD', 'SRS', 'QAS', 'DESIGN', 'TRACE', 'STP', 'ADL'];
const REQUIRED_SERVICE: string[] = ['PRD', 'DESIGN', 'STP', 'ADL'];
/** The documents whose references to IDs the check reads. The logs and the report name entries of the past. */
const REFERRING: string[] = ['PRD', 'SRS', 'QAS', 'DESIGN', 'TRACE', 'STP'];
/** The sections of PRD that the service variant omits. */
const SERVICE_PRD_OMITTED = /^(2|3|5)\. /;

function folderDocs(folder: string, name: string): Doc[] {
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter((file) => file.endsWith('.md'))
    .sort()
    .map((file) => parse(name, join(folder, file), readFileSync(join(folder, file), 'utf-8')));
}

function load(sdd: string): Project {
  const docs = new Map<string, Doc>();
  for (const name of DOCUMENTS) {
    const doc = read(sdd, name);
    if (doc) docs.set(name, doc);
  }
  const main = docs.get('DESIGN');
  return {
    sdd,
    docs,
    design: [...(main ? [main] : []), ...folderDocs(join(sdd, 'design'), 'DESIGN')],
    adrs: folderDocs(join(sdd, 'adr'), 'ADR'),
    service: !docs.has('SRS'),
    defined: new Map<string, Definition>(),
    found: [],
  };
}

function report(project: Project, file: string, line: number, kind: Finding['kind'], group: Group, text: string): void {
  project.found.push({ file, line, kind, group, text });
}

// ---------------------------------------------------------------- skeleton

interface Slot {
  text: string;
  /** The pattern of a heading with a placeholder. `null` for a fixed heading. */
  pattern: RegExp | null;
}

const GUIDE_MARK = /^\s*<!--\s*\/?guide\s*-->\s*$/;

/** The top-level headings of a template that a document takes. */
function templateSlots(template: Doc): Slot[] {
  const guide = guideLines(template);
  return headings(template)
    .filter((heading) => heading.level === 2 && !guide[heading.line - 1])
    .map((heading) => {
      if (!/\[[^\]]*\]/.test(heading.text)) return { text: heading.text, pattern: null };
      const source = heading.text
        .split(/\[[^\]]*\]/)
        .map((part) => part.replace(/[.*+?^${}()|\\]/g, '\\$&').replace(/\d+/g, '\\d+'))
        .join('.+');
      return { text: heading.text, pattern: new RegExp(`^${source}$`) };
    });
}

function checkSections(project: Project, doc: Doc, slots: Slot[]): void {
  const optional = (slot: Slot): boolean => project.service && doc.name === 'PRD' && SERVICE_PRD_OMITTED.test(slot.text);
  const missing = (slot: Slot, line: number): void => {
    if (slot.pattern === null && !optional(slot)) {
      report(project, doc.file, line, 'error', 'skeleton', `the section "${slot.text}" of the template is missing`);
    }
  };
  let at = 0;
  for (const heading of headings(doc).filter((item) => item.level === 2)) {
    const fixed = slots.findIndex((slot, index) => index >= at && slot.pattern === null && slot.text === heading.text);
    if (fixed >= 0) {
      for (const slot of slots.slice(at, fixed)) missing(slot, heading.line);
      at = fixed + 1;
      continue;
    }
    if (slots.some((slot) => slot.pattern === null && slot.text === heading.text)) {
      report(project, doc.file, heading.line, 'error', 'skeleton', `the section "${heading.text}" is not at its place of the template, or it is there two times`);
      continue;
    }
    let matched = -1;
    for (let index = at > 0 && slots[at - 1].pattern !== null ? at - 1 : at; index < slots.length; index += 1) {
      const pattern = slots[index].pattern;
      if (pattern === null) break;
      if (pattern.test(heading.text)) {
        matched = index;
        break;
      }
    }
    if (matched >= 0) at = matched + 1;
    else report(project, doc.file, heading.line, 'error', 'skeleton', `the template has no section "${heading.text}" at this place`);
  }
  for (const slot of slots.slice(at)) missing(slot, doc.lines.length);
}

/** False if the document is a test report of an older form: the check then reads no more of it. */
function checkMarksAndVersion(project: Project, doc: Doc, template: Doc): boolean {
  const version = template.lines.find((line) => line.includes('SDD template version:'))?.trim();
  const missing = version !== undefined && !doc.lines.some((line) => line.trim() === version);
  if (missing && doc.name === 'STR') {
    // The report changes only with a test run, so its older form is no defect.
    report(project, doc.file, 1, 'verify', 'skeleton', `the report has no line "${version}": it has an older form until the next test run`);
    return false;
  }
  for (const [index, line] of doc.lines.entries()) {
    if (!doc.code[index] && GUIDE_MARK.test(line)) {
      report(project, doc.file, index + 1, 'error', 'skeleton', 'a guide block of the template is in the document');
    }
  }
  if (missing) report(project, doc.file, 1, 'error', 'skeleton', `the line "${version}" is missing`);
  return true;
}

const RULE_LINE = /^([-*_])(?:\s*\1){2,}$/;

/** The lines with text between the title and the first section. The title, the line of the version, a comment and a horizontal rule are no text. */
function preamble(doc: Doc, guide: boolean[]): { line: number; text: string }[] {
  const first = headings(doc).find((heading) => heading.level === 2 && !guide[heading.line - 1])?.line ?? doc.lines.length + 1;
  const found: { line: number; text: string }[] = [];
  let comment = false;
  for (let line = 1; line < first; line += 1) {
    if (guide[line - 1]) continue;
    let text = doc.lines[line - 1];
    if (comment) {
      const end = text.indexOf('-->');
      if (end < 0) continue;
      comment = false;
      text = text.slice(end + 3);
    }
    text = text.replace(/<!--.*?-->/g, '');
    const start = text.indexOf('<!--');
    if (start >= 0) {
      comment = true;
      text = text.slice(0, start);
    }
    text = text.trim();
    if (text === '' || /^#\s/.test(text) || text.includes('SDD template version:') || RULE_LINE.test(text)) continue;
    found.push({ line, text });
  }
  return found;
}

/** For each line of a template: the line is in a guide block, with the two marks. */
function guideLines(template: Doc): boolean[] {
  const guide: boolean[] = [];
  let inside = false;
  for (const line of template.lines) {
    if (/^\s*<!--\s*guide\s*-->/.test(line)) inside = true;
    guide.push(inside);
    if (/^\s*<!--\s*\/guide\s*-->/.test(line)) inside = false;
  }
  return guide;
}

/** A pattern for a line of a template: each placeholder in brackets matches any text. */
function placeholderPattern(text: string): RegExp {
  const source = text
    .split(/\[[^\]]*\]/)
    .map((part) => part.replace(/[.*+?^${}()|\\]/g, '\\$&'))
    .join('.+');
  return new RegExp(`^${source}$`);
}

function checkPreamble(project: Project, doc: Doc, template: Doc): void {
  const allowed = preamble(template, guideLines(template)).map((item) => placeholderPattern(item.text));
  const extra = preamble(doc, []).find((item) => !allowed.some((pattern) => pattern.test(item.text)));
  if (extra) report(project, doc.file, extra.line, 'error', 'skeleton', 'the document has text before its first section; the template has no text there');
}

function checkSkeleton(project: Project, templates: string): void {
  const required = project.service ? REQUIRED_SERVICE : REQUIRED_FULL;
  for (const name of DOCUMENTS) {
    const doc = project.docs.get(name);
    const template = read(templates, name);
    if (!doc) {
      if (required.includes(name)) report(project, join(project.sdd, `${name}.md`), 1, 'error', 'skeleton', 'the document is missing');
      continue;
    }
    if (!template) continue;
    if (!checkMarksAndVersion(project, doc, template)) continue;
    checkPreamble(project, doc, template);
    checkSections(project, doc, templateSlots(template));
  }
  const template = read(templates, 'ADR');
  if (template) for (const adr of project.adrs) checkMarksAndVersion(project, adr, template);
}

// --------------------------------------------------------------------- ids

/** The ID that a heading or a list item defines, if the document is the owner of the ID. */
function definedId(doc: Doc, line: string): string | null {
  const token = /^#{1,6}\s+(\S+)/.exec(line)?.[1] ?? /^\s*[-*]\s+\*\*([^*]+)\*\*/.exec(line)?.[1];
  if (token === undefined) return null;
  const name = plain(token).replace(/[:.]$/, '');
  const ids = idsIn(name);
  return ids.length === 1 && ids[0] === name && owner(name) === doc.name ? name : null;
}

function wholeDocument(doc: Doc): Row[] {
  return rows(doc, { from: 1, to: doc.lines.length });
}

function checkIds(project: Project): void {
  const define = (id: string, doc: Doc, line: number): void => {
    if (project.defined.has(id)) report(project, doc.file, line, 'error', 'ids', `${id} is defined two times`);
    else project.defined.set(id, { doc, line });
  };
  const owners: Doc[] = [...project.docs.values()].filter((doc) => doc.name !== 'DESIGN');
  for (const doc of [...owners, ...project.design]) {
    for (const [index, line] of doc.lines.entries()) {
      if (doc.code[index]) continue;
      const id = definedId(doc, line);
      if (id !== null) define(id, doc, index + 1);
    }
  }
  const stp = project.docs.get('STP');
  if (stp) {
    for (const row of wholeDocument(stp)) {
      const id = plain(row.cells[0] ?? '');
      if (/^M-\d+$/.test(id)) define(id, stp, row.line);
    }
  }
  const referring: Doc[] = [...owners.filter((doc) => REFERRING.includes(doc.name)), ...project.design];
  for (const doc of referring) {
    const reported = new Set<string>();
    for (const [index, line] of doc.lines.entries()) {
      if (doc.code[index]) continue;
      for (const id of referredIds(line)) {
        if (project.defined.has(id) || reported.has(id)) continue;
        reported.add(id);
        report(project, doc.file, index + 1, 'error', 'ids', `${id} is not defined in ${owner(id)}.md`);
      }
    }
  }
}

/** The place of each document in the order of the documents. SRS and QAS have the same place. */
const ORDER: Record<string, number> = { PRD: 0, SRS: 1, QAS: 1, DESIGN: 2, STP: 3, TRACE: 4 };
const LINK = /\]\(\s*(?:[^)\s]*\/)?(PRD|SRS|QAS|DESIGN|TRACE|STP)\.md(?:#[^)]*)?\s*\)/g;

/** A document names only the documents before it. QAS can link SRS in its section of the default values. */
function checkOrder(project: Project): void {
  const referring: Doc[] = [...[...project.docs.values()].filter((doc) => doc.name !== 'DESIGN' && REFERRING.includes(doc.name)), ...project.design];
  for (const doc of referring) {
    const place = ORDER[doc.name];
    const later = (name: string): boolean => name !== doc.name && ORDER[name] >= place;
    const values = doc.name === 'QAS' ? range(doc, (heading) => heading.text === 'Default values') : null;
    const reported = new Set<string>();
    const once = (key: string, line: number, text: string): void => {
      if (reported.has(key)) return;
      reported.add(key);
      report(project, doc.file, line, 'error', 'ids', text);
    };
    for (const [index, line] of doc.lines.entries()) {
      if (doc.code[index]) continue;
      for (const id of referredIds(line)) {
        if (later(owner(id))) once(id, index + 1, `${doc.name}.md names ${id} of ${owner(id)}.md, a document that is not before it`);
      }
      for (const link of line.matchAll(LINK)) {
        const target = link[1];
        const value = values !== null && target === 'SRS' && index + 1 >= values.from && index + 1 <= values.to;
        if (later(target) && !value) once(`link ${target}`, index + 1, `${doc.name}.md has a link to ${target}.md, a document that is not before it`);
      }
    }
  }
}

// -------------------------------------------------------------------- maps

interface Table {
  /** The line of the heading of the section. */
  line: number;
  rows: Row[];
}

function table(doc: Doc, accept: (heading: Heading) => boolean): Table | null {
  const lines = range(doc, accept);
  return lines ? { line: lines.from - 1, rows: rows(doc, lines) } : null;
}

function definedWith(project: Project, prefixes: string[]): [string, Definition][] {
  return [...project.defined.entries()].filter(([id]) => prefixes.some((prefix) => id.startsWith(prefix)));
}

/** Each entry with a prefix must be in a cell of the table: the first cell, or one of the other cells. */
function checkMap(project: Project, doc: Doc, map: Table, prefixes: string[], first: boolean, name: string): void {
  const named = new Set<string>(map.rows.flatMap((row) => idsIn((first ? row.cells.slice(0, 1) : row.cells.slice(1)).join(' '))));
  for (const [id, definition] of definedWith(project, prefixes)) {
    if (named.has(id)) continue;
    if (first) report(project, doc.file, map.line, 'error', 'maps', `${id} is not in the ${name}`);
    else report(project, definition.doc.file, definition.line, 'error', 'maps', `${id} is in no row of the ${name} of ${doc.name}.md`);
  }
}

function checkConstraintTargets(project: Project, design: Doc, map: Table): void {
  const numbers = project.design.flatMap((doc) => headings(doc).map((heading) => /^(\d+(?:\.\d+)*)[.\s]/.exec(heading.text)?.[1] ?? ''));
  for (const row of map.rows) {
    const constraint = plain(row.cells[0] ?? '');
    for (const target of (row.cells[1] ?? '').split(',').map(plain)) {
      if (!/^\d+(\.\d+)*$/.test(target)) continue;
      if (numbers.includes(target)) report(project, design.file, row.line, 'verify', 'maps', `check that section ${target} obeys ${constraint}`);
      else report(project, design.file, row.line, 'error', 'maps', `the constraint map names section ${target}; DESIGN.md has no such section`);
    }
  }
}

function checkChoices(project: Project, design: Doc): void {
  const named = new Set<string>();
  for (const [id, definition] of definedWith(project, ['AC-'])) {
    const lines = range(definition.doc, (heading) => heading.line === definition.line);
    const field = lines ? definition.doc.lines.slice(lines.from - 1, lines.to).find((line) => /\*\*Scenarios:\*\*/.test(line)) : undefined;
    const scenarios = idsIn(field ?? '').filter((scenario) => scenario.startsWith('QAS-'));
    if (scenarios.length === 0) report(project, definition.doc.file, definition.line, 'error', 'maps', `${id} names no scenario`);
    for (const scenario of scenarios) named.add(scenario);
  }
  const section = headings(design).find((heading) => /Architecture choices$/.test(heading.text));
  for (const [id] of definedWith(project, ['QAS-'])) {
    if (id.startsWith('QAS-OI-') || named.has(id)) continue;
    report(project, design.file, section?.line ?? 1, 'error', 'maps', `no architecture choice names ${id}`);
  }
}

function checkMaps(project: Project): void {
  const srs = project.docs.get('SRS');
  const qas = project.docs.get('QAS');
  const design = project.docs.get('DESIGN');
  const trace = project.docs.get('TRACE');
  const stp = project.docs.get('STP');
  const stories = srs ? table(srs, (heading) => heading.text === 'Story map') : null;
  if (srs && stories) {
    checkMap(project, srs, stories, ['S-'], true, 'story map');
    checkMap(project, srs, stories, ['REQ-', 'UI-'], false, 'story map');
  }
  const prdMap = qas ? table(qas, (heading) => heading.text === 'PRD map') : null;
  if (qas && prdMap) {
    checkMap(project, qas, prdMap, ['S-', 'D-', 'C-'], true, 'PRD map');
    const scenarios = new Set<string>(prdMap.rows.flatMap((row) => idsIn(row.cells.slice(1).join(' '))));
    for (const [id, definition] of definedWith(project, ['QAS-'])) {
      if (!id.startsWith('QAS-OI-') && !scenarios.has(id)) {
        report(project, definition.doc.file, definition.line, 'error', 'maps', `${id} is in no row of the PRD map`);
      }
    }
  }
  if (design) {
    const constraints = table(design, (heading) => /Constraint map$/.test(heading.text));
    if (constraints) {
      checkMap(project, design, constraints, ['C-', 'DC-'], true, 'constraint map');
      checkConstraintTargets(project, design, constraints);
    }
    checkChoices(project, design);
  }
  if (srs && trace) {
    const requirements = table(trace, (heading) => /Requirements$/.test(heading.text));
    if (requirements) {
      checkMap(project, trace, requirements, ['REQ-', 'UI-'], true, 'table of TRACE.md');
      checkTracePlaces(project, trace, requirements);
    }
  }
  if (stp) {
    const verified = new Set<string>(wholeDocument(stp).flatMap((row) => (row.cells.length >= 3 ? idsIn(row.cells[row.cells.length - 1]) : [])));
    for (const [id, definition] of definedWith(project, ['REQ-', 'QAS-'])) {
      if (!id.startsWith('QAS-OI-') && !verified.has(id)) {
        report(project, definition.doc.file, definition.line, 'error', 'maps', `no row of STP.md names ${id}`);
      }
    }
    checkTestRows(project, stp);
  }
}

/** The names that the lines give: each node of a flowchart, each bold start of a list item, each first cell of a table row. */
function namesIn(doc: Doc, lines: Range | null): Set<string> {
  const names = new Set<string>();
  if (lines === null) return names;
  for (const block of doc.blocks) {
    if (block.language !== 'mermaid' || block.line < lines.from || block.line > lines.to) continue;
    if (/^(flowchart|graph)\b/.test(typeLine(block.lines))) for (const element of flowchart(block.lines).elements) names.add(element);
  }
  for (let line = lines.from; line <= lines.to; line += 1) {
    const item = doc.code[line - 1] ? null : /^\s*[-*]\s+\*\*([^*]+)\*\*/.exec(doc.lines[line - 1]);
    if (item) names.add(elementName(item[1]));
  }
  for (const row of rows(doc, lines)) names.add(elementName(plain(row.cells[0] ?? '')));
  return names;
}

function sectionRange(doc: Doc, number: string): Range | null {
  return range(doc, (heading) => heading.text.startsWith(`${number} `) || heading.text.startsWith(`${number}. `));
}

/** The path of a row ends at the module. Its container and its component have their names from DESIGN. */
function checkTracePlaces(project: Project, trace: Doc, requirements: Table): void {
  const design = project.docs.get('DESIGN');
  if (!design) return;
  const containers = new Set<string>([...namesIn(design, sectionRange(design, '3')), ...namesIn(design, sectionRange(design, '4'))]);
  const components = new Set<string>([...namesIn(design, sectionRange(design, '5')), ...namesIn(design, sectionRange(design, '6.2'))]);
  for (const doc of project.design) {
    if (doc !== design) for (const name of namesIn(doc, { from: 1, to: doc.lines.length })) components.add(name);
  }
  const extra = requirements.rows.find((row) => row.cells.length > 4);
  if (extra) report(project, trace.file, extra.line, 'error', 'maps', 'TRACE.md has no column after the module');
  for (const row of requirements.rows) {
    const container = plain(row.cells[1] ?? '');
    const component = plain(row.cells[2] ?? '');
    if (!EMPTY_CELL.test(container) && !containers.has(elementName(container))) {
      report(project, trace.file, row.line, 'error', 'maps', `the container ${container} of TRACE.md is not in sections 3 and 4 of DESIGN.md`);
    }
    if (!EMPTY_CELL.test(component) && !components.has(elementName(component))) {
      report(project, trace.file, row.line, 'error', 'maps', `the component ${component} of TRACE.md is not in section 5 and not in section 6.2 of DESIGN.md`);
    }
  }
}

/** A test is in one row. A row can name a section of DESIGN: the section must exist. */
function checkTestRows(project: Project, stp: Doc): void {
  const numbers = project.design.flatMap((doc) => headings(doc).map((heading) => /^(\d+(?:\.\d+)*)[.\s]/.exec(heading.text)?.[1] ?? ''));
  const seen = new Set<string>();
  for (const row of wholeDocument(stp)) {
    const first = row.cells[0] ?? '';
    const test = named(first);
    // A placeholder of the template, an ID of an open issue and an empty cell name no test.
    if (test !== '' && !/^\[.*\]$/.test(first.trim()) && !idsIn(test).some((id) => id === test && !/^M-\d+$/.test(id))) {
      if (seen.has(test)) report(project, stp.file, row.line, 'error', 'maps', `the test ${test} is in two rows`);
      seen.add(test);
    }
    if (row.cells.length < 3) continue;
    for (const section of row.cells[row.cells.length - 1].matchAll(/\bDESIGN\s+(\d+(?:\.\d+)*)/g)) {
      if (!numbers.includes(section[1])) {
        report(project, stp.file, row.line, 'error', 'maps', `a row names section ${section[1]} of DESIGN.md; DESIGN.md has no such section`);
      }
    }
  }
}

// ------------------------------------------------------------------- paths

function checkPaths(project: Project): void {
  const main = project.docs.get('DESIGN');
  if (!main) return;
  const elements = new Set<string>();
  const relations: { from: string; to: string; line: number }[] = [];
  const participants: { name: string; line: number }[] = [];
  const messages = new Set<string>();
  const parts = new Map<string, Set<string>>();
  const pair = (first: string, second: string): string => [first, second].sort().join('\n');
  // The element and each element inside it.
  const withParts = (element: string, seen: Set<string> = new Set<string>()): Set<string> => {
    if (seen.has(element)) return seen;
    seen.add(element);
    for (const part of parts.get(element) ?? []) withParts(part, seen);
    return seen;
  };
  const hasMessage = (from: string, to: string): boolean =>
    [...withParts(from)].some((first) => [...withParts(to)].some((second) => messages.has(pair(first, second))));
  for (const doc of project.design) {
    for (const block of doc.blocks.filter((item) => item.language === 'mermaid')) {
      const type = typeLine(block.lines);
      const section = doc === main ? sectionOf(doc, block.line) : '5';
      if (/^(flowchart|graph)\b/.test(type) && ['3', '4', '5'].includes(section)) {
        const chart = flowchart(block.lines);
        for (const element of chart.elements) elements.add(element);
        for (const [group, names] of chart.parts) parts.set(group, new Set<string>([...(parts.get(group) ?? []), ...names]));
        if (section === '5') continue;
        for (const relation of chart.relations) {
          if (!relation.utility && !relation.external && relation.from !== relation.to) relations.push({ from: relation.from, to: relation.to, line: block.line + relation.line });
        }
      } else if (type.startsWith('sequenceDiagram') && doc === main && ['2', '7'].includes(section)) {
        const diagram = sequence(block.lines);
        for (const participant of diagram.participants) participants.push({ name: participant.name, line: block.line + participant.line });
        for (const message of diagram.messages) messages.add(pair(message.from, message.to));
      }
    }
  }
  for (const participant of participants) {
    if (!elements.has(participant.name)) {
      report(project, main.file, participant.line, 'error', 'paths', `the participant "${participant.name}" is no element of sections 3 to 5`);
    }
  }
  for (const relation of relations) {
    if (!hasMessage(relation.from, relation.to)) {
      report(project, main.file, relation.line, 'error', 'paths', `the relation "${relation.from}" – "${relation.to}" has no message in section 7 or 2`);
    }
  }
}

// ------------------------------------------------------------------- files

const EMPTY_CELL = /^[—–-]?$/;

/** The path or the name in a table cell: the text of its first code span, or the cell without Markdown marks. */
function named(cell: string): string {
  return /`([^`]+)`/.exec(cell)?.[1].trim() ?? plain(cell);
}

/** The folder of the project, then the root of its repository if that is a different folder. */
function roots(sdd: string): string[] {
  const project = dirname(resolve(sdd));
  for (let folder = project; ; folder = dirname(folder)) {
    if (existsSync(join(folder, '.git'))) return folder === project ? [project] : [project, folder];
    if (dirname(folder) === folder) return [project];
  }
}

/** The file of a path that starts at one of the folders. `null` if no folder has it. */
function locate(folders: string[], path: string): string | null {
  return folders.map((folder) => join(folder, path)).find((file) => existsSync(file)) ?? null;
}

function checkTraceFiles(project: Project, folders: string[]): void {
  const trace = project.docs.get('TRACE');
  const requirements = trace ? table(trace, (heading) => /Requirements$/.test(heading.text)) : null;
  if (!trace || !requirements) return;
  for (const row of requirements.rows) {
    const module = named(row.cells[3] ?? '');
    if (!EMPTY_CELL.test(module) && locate(folders, module) === null) {
      report(project, trace.file, row.line, 'error', 'files', `the module ${module} does not exist`);
    }
  }
}

function checkTestFiles(project: Project, folders: string[]): void {
  const stp = project.docs.get('STP');
  if (!stp) return;
  for (const row of wholeDocument(stp)) {
    const test = plain(row.cells[0] ?? '');
    if (test === '' || /^M-\d+$/.test(test) || idsIn(test).some((id) => id === test)) continue;
    const [path, ...names] = named(row.cells[0] ?? '').split('::');
    if (names.length === 0) {
      if (path.includes('/') && /\.[A-Za-z0-9]+$/.test(path)) {
        if (!path.includes('*') && locate(folders, path) === null) report(project, stp.file, row.line, 'error', 'files', `the test file ${path} does not exist`);
      } else if (sectionOf(stp, row.line) !== '7') {
        report(project, stp.file, row.line, 'verify', 'files', `the row gives no file for the test ${test}`);
      }
      continue;
    }
    if (path.includes('*')) continue;
    const file = locate(folders, path);
    if (file === null) {
      report(project, stp.file, row.line, 'error', 'files', `the test file ${path} does not exist`);
      continue;
    }
    const name = names[names.length - 1].replace(/[[(].*$/, '').trim();
    const parts = name.split(/\s+[/>]\s+/).filter((part) => part !== '');
    const text = statSync(file).isFile() ? readFileSync(file, 'utf-8') : null;
    if (text !== null && parts.some((part) => !text.includes(part))) {
      report(project, stp.file, row.line, 'verify', 'files', `the name of the test ${name} is not literal in ${path}`);
    }
  }
}

function checkFiles(project: Project): void {
  const folders = roots(project.sdd);
  checkTraceFiles(project, folders);
  checkTestFiles(project, folders);
  for (const [id, definition] of project.defined) {
    if (!/-OI-\d+$/.test(id)) continue;
    const line = definition.doc.lines[definition.line - 1];
    if (/#\d+|github\.com/.test(line)) {
      report(project, definition.doc.file, definition.line, 'verify', 'files', `check the state of the GitHub issue of ${id}`);
    }
  }
}

// -------------------------------------------------------------------- main

/** The findings for the `sdd/` folder of one project, in the order of the files and the lines. */
export function check(sdd: string, templates: string): Finding[] {
  const project = load(sdd);
  checkSkeleton(project, templates);
  checkIds(project);
  checkOrder(project);
  checkMaps(project);
  checkPaths(project);
  checkFiles(project);
  return project.found.sort((first, second) => first.file.localeCompare(second.file) || first.line - second.line);
}

/** The count of the errors of each group, and the count of the verify lines. */
export function summary(found: Finding[]): string {
  const errors = found.filter((finding) => finding.kind === 'error');
  const groups = GROUPS.map((group) => `${group} ${String(errors.filter((finding) => finding.group === group).length)}`).join(', ');
  return `${String(errors.length)} errors (${groups}), ${String(found.length - errors.length)} to verify`;
}

function main(args: string[]): number {
  const sdd = args[0];
  if (args.length !== 1 || sdd === undefined || !existsSync(sdd)) {
    console.error('Usage: check-trace SDD_FOLDER');
    return 2;
  }
  const found = check(sdd, join(import.meta.dirname, '..', 'templates'));
  for (const finding of found) console.log(`${finding.file}:${String(finding.line)}: ${finding.kind}: ${finding.text}`);
  console.log(`${sdd}: ${summary(found)}`);
  return found.some((finding) => finding.kind === 'error') ? 1 : 0;
}

if (import.meta.main) process.exitCode = main(process.argv.slice(2));
