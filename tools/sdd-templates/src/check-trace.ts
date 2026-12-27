// Checks the trace between the SDD documents of one project.
//   node check-trace.ts SDD_FOLDER
// It prints one line for each finding: `file:line: error: text` or `file:line: verify: text`.
// An error is a defect that the check proves. A verify line names an item that a person or an agent must check.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { elementName, flowchart, sequence, typeLine } from './sdd-diagrams.ts';
import type { Doc, Heading, Range, Row } from './sdd-text.ts';
import { headings, idsIn, owner, parse, plain, range, read, referredIds, rows, sectionOf, tables } from './sdd-text.ts';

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
  /** The SDD is a service SDD: the line of the template version of PRD says so. */
  service: boolean;
  defined: Map<string, Definition>;
  found: Finding[];
}

const DOCUMENTS: string[] = ['PRD', 'SRS', 'QAS', 'DESIGN', 'TRACE', 'STP', 'STR', 'ADL'];
const REQUIRED_FULL: string[] = ['PRD', 'SRS', 'QAS', 'DESIGN', 'TRACE', 'STP', 'ADL'];
const REQUIRED_SERVICE: string[] = ['PRD', 'DESIGN', 'TRACE', 'STP', 'ADL'];
/** The end of the template version in a document whose template has a text for the service SDD. */
const SERVICE_MARK = '/Service';
/** The words of a template that has a text for the service SDD. */
const SERVICE_TEXT = 'service SDD';
/** The documents whose references to IDs the check reads. The logs and the report name entries of the past. */
const REFERRING: string[] = ['PRD', 'SRS', 'QAS', 'DESIGN', 'TRACE', 'STP'];
/** The sections of PRD that a service SDD omits. */
const SERVICE_PRD_OMITTED = /^(2|3|5)\. /;

function folderDocs(folder: string, name: string): Doc[] {
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter((file) => file.endsWith('.md'))
    .sort()
    .map((file) => parse(name, join(folder, file), readFileSync(join(folder, file), 'utf-8')));
}

/** The template version that the document gives, e.g. `2/Service`. `null` if it has no such line. */
function versionOf(doc: Doc | undefined): string | null {
  for (const line of doc?.lines ?? []) {
    const version = /^\*\*SDD template version:\*\*\s*(\S+)\s*$/.exec(line.trim());
    if (version) return version[1];
  }
  return null;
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
    service: (versionOf(docs.get('PRD')) ?? versionOf(docs.get('TRACE')) ?? '').endsWith(SERVICE_MARK),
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
      if (pattern === null) continue;
      if (pattern.test(heading.text)) {
        matched = index;
        break;
      }
    }
    if (matched >= 0) {
      for (const slot of slots.slice(at, matched)) missing(slot, heading.line);
      at = matched + 1;
    }
    else report(project, doc.file, heading.line, 'error', 'skeleton', `the template has no section "${heading.text}" at this place`);
  }
  for (const slot of slots.slice(at)) missing(slot, doc.lines.length);
}

/** False if the document is a test report of an older form: the check then reads no more of it. */
function checkMarksAndVersion(project: Project, doc: Doc, template: Doc): boolean {
  const line = template.lines.find((text) => text.includes('SDD template version:'))?.trim();
  // A template with a text for the service SDD gives the version with the mark in such an SDD.
  const version = line !== undefined && project.service && template.lines.some((text) => text.includes(SERVICE_TEXT)) ? `${line}${SERVICE_MARK}` : line;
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
  const srs = project.docs.get('SRS');
  if (project.service && srs) report(project, srs.file, 1, 'error', 'skeleton', 'a service SDD has no SRS.md');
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

/** A link or a path to a file of the `sdd/` folder of an other project. */
const OTHER_SDD = /(?:https?:\/\/|\.\.\/)[^\s)]*\/sdd\/[^\s)]*\.md/;
/** A section number after a name, e.g. "design of the Agent Broker, section 6.1". The name is not the name of a document. */
const NAMED_SECTION = /\bof (?:the )?(?!(?:PRD|SRS|QAS|DESIGN|TRACE|STP|STR|ADL)(?:\.md)?\b)(`[^`]+`|[A-Z][\w-]*(?: [A-Z][\w-]*)*), sections? \d/g;

/** The names of the project itself: its terms, its containers and its components. An element of the system context is not one of them. */
function ownNames(project: Project): Set<string> {
  const names = new Set<string>();
  for (const doc of project.docs.values()) {
    const terms = range(doc, (heading) => heading.level === 2 && heading.text === 'Terms');
    for (let line = terms?.from ?? 1; terms && line <= terms.to; line += 1) {
      const item = doc.code[line - 1] ? null : TERM.exec(doc.lines[line - 1]);
      if (item) names.add(elementName(plain(item[1])));
    }
  }
  const design = project.docs.get('DESIGN');
  if (!design) return names;
  for (const number of ['4', '5']) for (const name of namesIn(design, sectionRange(design, number))) names.add(name);
  for (const doc of project.design) {
    if (doc !== design) for (const name of namesIn(doc, { from: 1, to: doc.lines.length })) names.add(name);
  }
  for (const name of namesIn(design, sectionRange(design, '3'))) names.delete(name);
  return names;
}

/** A document names an other project in words: no link to its documents and no section number of them. */
function checkOtherProjects(project: Project): void {
  const own = ownNames(project);
  const referring: Doc[] = [...[...project.docs.values()].filter((doc) => doc.name !== 'DESIGN' && REFERRING.includes(doc.name)), ...project.design];
  for (const doc of referring) {
    for (const [index, line] of doc.lines.entries()) {
      if (doc.code[index]) continue;
      if (OTHER_SDD.test(line)) {
        report(project, doc.file, index + 1, 'verify', 'ids', 'a link to an SDD document of an other project: name the project and its interface, operation or value in words');
      }
      if ([...line.matchAll(NAMED_SECTION)].some((match) => !own.has(elementName(match[1])))) {
        report(project, doc.file, index + 1, 'verify', 'ids', 'a section number of a document of an other project: name the interface, the operation or the value in words');
      }
    }
  }
}

/** A level in capital letters. A level in parentheses is the default of a value. */
const LOG_LEVEL = /(?<![\w(-])(?:WARNING|ERROR|INFO|DEBUG)(?![\w)-])/;
/** "logs" as a verb with a code span, with "a warning" or with "an error". After a word such as "the", "log" is a thing. */
const LOG_VERB = /(?<!\b(?:the|a|an|each|its|this|that|one|no|of) )\blog(?:s|ged)? (?:(?:an?|the|one) )?(?:`|(?<=(?:an?|one) )(?:warning|error)\b)/i;
/** A level as a code span, e.g. "with the level `warning`". */
const LOG_LEVEL_SPAN = /\b(?:with|at) the level `/;
/** A cell of a table that holds only a level: the value of a configuration key. */
const LEVEL_CELL = /\|\s*(?:WARNING|ERROR|INFO|DEBUG)\s*(?=\|)/g;
/** A heading of a section about the log. Its text can state log lines. "Log in" is no such heading. */
const LOG_SECTION = /\b(?:logs?(?! in\b)|logging|audit)\b/i;

/** True if the line states a log line: a level, or "logs" with the name of an event. The content of a code span is not read. */
function statesLogLine(line: string): boolean {
  const text = line.replace(/`[^`]*`/g, '`_`').replace(LEVEL_CELL, '|');
  return LOG_LEVEL.test(text) || LOG_VERB.test(text) || LOG_LEVEL_SPAN.test(text);
}

/** SRS and DESIGN state no log line, except in a section about the log. */
function checkLogStatements(project: Project): void {
  const srs = project.docs.get('SRS');
  for (const doc of [...(srs ? [srs] : []), ...project.design]) {
    const open: Heading[] = [];
    const all = headings(doc);
    let next = 0;
    for (const [index, line] of doc.lines.entries()) {
      while (next < all.length && all[next].line === index + 1) {
        while (open.length > 0 && open[open.length - 1].level >= all[next].level) open.pop();
        open.push(all[next]);
        next += 1;
      }
      if (doc.code[index] || /^#{1,6}\s/.test(line)) continue;
      if (open.some((heading) => LOG_SECTION.test(heading.text))) continue;
      if (statesLogLine(line)) {
        report(project, doc.file, index + 1, 'verify', 'skeleton', 'a statement about a log line: keep it only for an audit record, a log for the user, or a line that an interface or a procedure reads');
      }
    }
  }
}

const TERM = /^\s*[-*]\s+\*\*(.+?)\*\*\s*(.*)$/;
/** The order of the documents for the terms: the first document that uses a term defines it. */
const TERM_ORDER: string[] = ['PRD', 'SRS', 'QAS', 'DESIGN', 'TRACE', 'STP'];

interface TermEntry {
  line: number;
  /** The names that the entry defines, in lowercase. `A / B` is two names. */
  names: string[];
  /** The lines of the entry, from its first line to the line before the next entry. */
  text: string;
}

/** The text without Markdown marks, with one space between the words, in lowercase. */
function words(text: string): string {
  return plain(text).replace(/\s+/g, ' ').toLowerCase();
}

/** The entries of the section "Terms" of the document. A placeholder of the template is no entry. */
function termEntries(doc: Doc, lines: Range): TermEntry[] {
  const entries: TermEntry[] = [];
  for (let line = lines.from; line <= lines.to; line += 1) {
    const item = doc.code[line - 1] ? null : TERM.exec(doc.lines[line - 1]);
    const last = entries.at(-1);
    if (!item) {
      if (last) last.text += ` ${doc.lines[line - 1]}`;
      continue;
    }
    if (/^\[.*\]:?$/.test(item[1])) continue;
    const names = plain(item[1]).replace(/[:.]$/, '').split(/\s+\/\s+/).map((name) => words(name)).filter((name) => name !== '');
    entries.push({ line, names, text: doc.lines[line - 1] });
  }
  return entries;
}

/** True if the text has the name as a word or as words. The name can have a plural ending. */
function uses(text: string, name: string): boolean {
  const literal = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![a-z0-9])${literal}(?:e?s)?(?![a-z0-9])`).test(text);
}

/** One document defines a term: the first document that uses it. A document uses one name of each entry that it has. */
function checkTerms(project: Project): void {
  const first = new Map<string, Doc>();
  for (const name of TERM_ORDER) {
    const doc = project.docs.get(name);
    const lines = doc ? range(doc, (heading) => heading.level === 2 && heading.text === 'Terms') : null;
    if (!doc || !lines) continue;
    const files = name === 'DESIGN' ? project.design : [doc];
    const outside = words(files.flatMap((file) => (file === doc ? file.lines.filter((_, index) => index + 1 < lines.from || index + 1 > lines.to) : file.lines)).join(' '));
    const entries = termEntries(doc, lines);
    for (const entry of entries) {
      const others = words(entries.filter((other) => other !== entry).map((other) => other.text).join(' '));
      for (const term of entry.names) {
        const known = first.get(term);
        if (known === undefined) first.set(term, doc);
        else if (known !== doc) report(project, doc.file, entry.line, 'error', 'ids', `the term "${term}" has its definition in ${known.name}.md`);
      }
      if (entry.names.some((term) => uses(outside, term) || uses(others, term))) continue;
      report(project, doc.file, entry.line, 'verify', 'ids', `the term "${entry.names.join(' / ')}" is not in the text of this document`);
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

/** The number of the section of the heading, e.g. `6.1.1`. `null` for a heading with no number. */
function sectionNumber(heading: Heading): string | null {
  return /^(\d+(?:\.\d+)*)[.\s]/.exec(heading.text)?.[1] ?? null;
}

/** The section numbers of the headings of DESIGN, e.g. `6.1.1`. */
function sectionNumbers(project: Project): string[] {
  return project.design.flatMap((doc) => headings(doc).map((heading) => sectionNumber(heading) ?? ''));
}

function checkMapTargets(project: Project, design: Doc, map: Table): void {
  const numbers = sectionNumbers(project);
  for (const row of map.rows) {
    const entry = plain(row.cells[0] ?? '');
    for (const target of (row.cells[1] ?? '').split(',').map(plain)) {
      if (!/^\d+(\.\d+)*$/.test(target)) continue;
      if (numbers.includes(target)) report(project, design.file, row.line, 'verify', 'maps', `check the effect of ${entry} on section ${target}`);
      else report(project, design.file, row.line, 'error', 'maps', `the PRD map names section ${target}; DESIGN.md has no such section`);
    }
  }
}

/** True if the right side of a row of a map names an item: an ID or a section number. */
function hasEffect(row: Row): boolean {
  const right = row.cells.slice(1).join(', ');
  return idsIn(right).length > 0 || right.split(',').some((part) => /^\d+(\.\d+)*$/.test(plain(part)));
}

/** A driver has an effect in a minimum of one map. A constraint with no effect is an item to check. */
function checkEffects(project: Project, drivers: Table[], constraints: Table[], design: Table[]): void {
  const none = (id: string, maps: Table[]): boolean => {
    const listed = maps.flatMap((map) => map.rows.filter((row) => idsIn(row.cells[0] ?? '').includes(id)));
    return listed.length > 0 && !listed.some(hasEffect);
  };
  const text = 'each map that lists it gives "none"';
  for (const [id, definition] of definedWith(project, ['D-', 'C-', 'DC-'])) {
    if (id.startsWith('D-')) {
      if (none(id, drivers)) report(project, definition.doc.file, definition.line, 'error', 'maps', `${id} has no effect: ${text}`);
    } else if (none(id, id.startsWith('C-') ? constraints : design)) {
      report(project, definition.doc.file, definition.line, 'verify', 'maps', `check ${id}: ${text}`);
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
  const srsMap = srs ? table(srs, (heading) => heading.text === 'PRD map') : null;
  if (srs && srsMap) {
    checkMap(project, srs, srsMap, ['S-', 'D-'], true, 'PRD map of SRS.md');
    checkMap(project, srs, srsMap, ['REQ-', 'UI-'], false, 'PRD map');
  }
  const qasMap = qas ? table(qas, (heading) => heading.text === 'PRD map') : null;
  if (qas && qasMap) {
    checkMap(project, qas, qasMap, ['D-', 'C-'], true, 'PRD map of QAS.md');
    for (const row of qasMap.rows) {
      for (const story of idsIn(row.cells[0] ?? '').filter((id) => id.startsWith('S-'))) {
        report(project, qas.file, row.line, 'error', 'maps', `the PRD map of QAS.md has a row for ${story}: a scenario relates to a driver or a constraint`);
      }
    }
    const scenarios = new Set<string>(qasMap.rows.flatMap((row) => idsIn(row.cells.slice(1).join(' '))));
    for (const [id, definition] of definedWith(project, ['QAS-'])) {
      if (!id.startsWith('QAS-OI-') && !scenarios.has(id)) {
        report(project, definition.doc.file, definition.line, 'error', 'maps', `${id} is in no row of the PRD map of QAS.md`);
      }
    }
  }
  const designMap = design ? table(design, (heading) => /^1\.2\.? PRD map$/.test(heading.text)) : null;
  if (design) {
    if (designMap) {
      checkMap(project, design, designMap, ['D-', 'C-', 'DC-'], true, 'PRD map of DESIGN.md');
      checkMapTargets(project, design, designMap);
    }
    checkChoices(project, design);
  }
  const present = (maps: (Table | null)[]): Table[] => maps.filter((map) => map !== null);
  checkEffects(project, present([srsMap, qasMap, designMap]), present([qasMap, designMap]), present([designMap]));
  const places = trace ? table(trace, (heading) => /Requirements$/.test(heading.text)) : null;
  if (trace && places) {
    if (project.service) checkServiceTrace(project, trace, places);
    else checkMap(project, trace, places, ['REQ-', 'UI-'], true, 'table of TRACE.md');
    checkTracePlaces(project, trace, places);
  }
  if (stp) checkTestRows(project, stp);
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

/** The container cell of a row whose implementation runs outside each container. */
const HOST = 'host';

/** The name of the library in a module cell of the form `library <name>`. `null` for an other module. */
function libraryOf(cell: string): string | null {
  return /^library\s+(\S.*)$/i.exec(unmarked(cell))?.[1] ?? null;
}

/** True if the text has the name as a word, without case. A letter, a digit, `_` or `-` next to the name makes a longer word. */
function hasWord(text: string, name: string): boolean {
  const source = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![\\w-])${source}(?![\\w-])`, 'i').test(text);
}

/**
 * The path of a row ends at the module. Its container and its component have their names from DESIGN.
 * A row with the container `host` has no component and a path. A library as the module is a dependency of DESIGN.
 */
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
  const dependencies = sectionRange(design, '9');
  const deployment = dependencies ? design.lines.slice(dependencies.from - 1, dependencies.to).join('\n') : '';
  for (const row of requirements.rows) {
    const container = plain(row.cells[1] ?? '');
    const component = plain(row.cells[2] ?? '');
    const library = libraryOf(row.cells[3] ?? '');
    if (elementName(container) === HOST && !containers.has(HOST)) {
      if (!EMPTY_CELL.test(component)) {
        report(project, trace.file, row.line, 'error', 'maps', `a row of TRACE.md with the container host has no component: ${component}`);
      }
      if (library !== null || EMPTY_CELL.test(named(row.cells[3] ?? ''))) {
        report(project, trace.file, row.line, 'error', 'maps', 'a row of TRACE.md with the container host needs a path as its module');
      }
      continue;
    }
    if (!EMPTY_CELL.test(container) && !containers.has(elementName(container))) {
      report(project, trace.file, row.line, 'error', 'maps', `the container ${container} of TRACE.md is not in sections 3 and 4 of DESIGN.md`);
    }
    if (!EMPTY_CELL.test(component) && !components.has(elementName(component))) {
      report(project, trace.file, row.line, 'error', 'maps', `the component ${component} of TRACE.md is not in section 5 and not in section 6.2 of DESIGN.md`);
    }
    if (library !== null && !hasWord(deployment, library)) {
      report(project, trace.file, row.line, 'error', 'maps', `the library ${library} of TRACE.md is not in section 9 of DESIGN.md`);
    }
  }
}

/** The text of a cell without the marks of a code span and of bold text. The brackets of a placeholder stay. */
function unmarked(cell: string): string {
  return cell.replace(/[`*]/g, '').trim();
}

interface ItemRow {
  line: number;
  /** The first cell without the marks of a code span and of bold text. */
  item: string;
  /** The cell of the tests, or an empty text. */
  tests: string;
}

/** The rows of the tables of items of STP: the tables with the column "Item" in the numbered sections. */
function itemRows(stp: Doc): ItemRow[] {
  return tables(stp, { from: 1, to: stp.lines.length })
    .filter((block) => plain(block.header[0] ?? '').toLowerCase() === 'item')
    .flatMap((block) => block.rows)
    .filter((row) => sectionOf(stp, row.line) !== '')
    .map((row) => ({ line: row.line, item: unmarked(row.cells[0] ?? ''), tests: row.cells[1] ?? '' }));
}

interface DesignItem {
  section: string;
  /** The named topic in the section. `null` for the section itself. */
  topic: string | null;
}

/** The item of DESIGN that the text names: `DESIGN 6.1.1` or `DESIGN 6.1.1: topic`. `null` for an other text. */
function designItem(text: string): DesignItem | null {
  const item = /^DESIGN\s+(\d+(?:\.\d+)*)(?:\s*:\s*(.+))?$/.exec(text);
  return item ? { section: item[1], topic: item[2] ?? null } : null;
}

/** A heading with no number, or the bold start of a paragraph or of a list item. */
const TOPIC = /^#{1,6}\s+(?!\d+(?:\.\d+)*\.?\s)(.+?)\s*$|^\s*(?:[-*]\s+)?\*\*([^*]+)\*\*/;

/** The name of a topic in the line. `null` for a line with no topic. */
function topicIn(doc: Doc, line: number): string | null {
  if (doc.code[line - 1]) return null;
  const topic = TOPIC.exec(doc.lines[line - 1]);
  return topic ? plain(topic[1] ?? topic[2]).replace(/[\s:;,.]+$/, '') : null;
}

/** The names that the section of DESIGN gives to its topics: a heading with no number, and the bold start of a paragraph or of a list item. */
function topicNames(project: Project, section: string): Set<string> {
  const names = new Set<string>();
  for (const doc of project.design) {
    const lines = sectionRange(doc, section);
    for (let line = lines?.from ?? 1; lines && line <= lines.to; line += 1) {
      const name = topicIn(doc, line);
      if (name !== null) names.add(elementName(name));
    }
  }
  return names;
}

/** The headers of the first column of a table whose rows are items: the words for a structural element. */
const ITEM_HEADERS: ReadonlySet<string> = new Set<string>(['container', 'component', 'port', 'part']);

/** A topic that needs no row of STP. */
const TOPIC_WITHOUT_TEST: string = 'known limits';

/** A name that a line of DESIGN gives: a topic, or the first cell of a row of a table. */
interface Name {
  line: number;
  /** The name without Markdown marks. */
  text: string;
  /** The name as the check compares it. */
  key: string;
}

/** The parts of a numbered section of DESIGN.md that are in no numbered subsection of it. */
interface SectionNames {
  number: string;
  topics: Name[];
  /** The tables of structural elements before the first topic: each table with one name for each different first cell. */
  tables: Name[][];
}

/** The name of a row as the check compares it: the first cell without a part in parentheses at its end. */
function rowName(cell: string): string {
  const text = plain(cell);
  return elementName(text.replace(/\s*\([^()]*\)$/, '')) || elementName(text);
}

function unique(names: Name[]): Name[] {
  return names.filter((name, index) => name.key !== '' && names.findIndex((other) => other.key === name.key) === index);
}

/** The topics and the tables of each numbered section of DESIGN.md. */
function sectionNames(design: Doc): SectionNames[] {
  const all = headings(design);
  const found: SectionNames[] = [];
  for (const [index, heading] of all.entries()) {
    const number = sectionNumber(heading);
    if (number === null) continue;
    const next = all.slice(index + 1).find((other) => sectionNumber(other) !== null);
    const to = next ? next.line - 1 : design.lines.length;
    const topics: Name[] = [];
    for (let line = heading.line + 1; line <= to; line += 1) {
      const text = topicIn(design, line);
      if (text !== null) topics.push({ line, text, key: elementName(text) });
    }
    const first = topics[0]?.line ?? to + 1;
    const blocks = first > heading.line + 1 ? tables(design, { from: heading.line + 1, to: first - 1 }) : [];
    const names = blocks.filter((block) => ITEM_HEADERS.has(elementName(plain(block.header[0] ?? '')))).map((block) =>
      unique(block.rows.filter((row) => !/^\[.*\]$/.test(unmarked(row.cells[0] ?? ''))).map((row) => ({ line: row.line, text: plain(row.cells[0] ?? ''), key: rowName(row.cells[0] ?? '') }))),
    );
    found.push({ number, topics: unique(topics), tables: names.filter((table) => table.length > 0) });
  }
  return found;
}

/** True if a row of a table of the section is an item: section 6.1 or 6.2, or a numbered subsection of them. */
function hasRowItems(section: string): boolean {
  return /^6\.[12](\.|$)/.test(section);
}

/** The section of the item exists. Its topic is a name that the section gives. */
function checkDesignItem(project: Project, doc: Doc, line: number, item: DesignItem, numbers: string[]): void {
  if (!numbers.includes(item.section)) {
    report(project, doc.file, line, 'error', 'maps', `a row names section ${item.section} of DESIGN.md; DESIGN.md has no such section`);
    return;
  }
  if (item.topic === null || PLACEHOLDER.test(item.topic)) return;
  if (topicNames(project, item.section).has(elementName(item.topic))) return;
  const design = project.docs.get('DESIGN');
  const section = design && hasRowItems(item.section) ? sectionNames(design).find((names) => names.number === item.section) : undefined;
  if (section?.tables.some((table) => table.some((name) => name.key === rowName(item.topic ?? '')))) return;
  report(project, doc.file, line, 'verify', 'maps', `check the topic "${item.topic}" of the row: section ${item.section} of DESIGN.md gives no such name`);
}

/** Each row of a table of structural elements of sections 6.1 and 6.2 of DESIGN is in a row of the document. A row for the section is sufficient for a table with one name. */
function checkRowItems(project: Project, design: Doc, named: DesignItem[], document: string): void {
  for (const section of sectionNames(design).filter((names) => hasRowItems(names.number))) {
    const items = named.filter((item) => item.section === section.number);
    const keys = new Set<string>(items.flatMap((item) => (item.topic === null ? [] : [rowName(item.topic)])));
    for (const table of section.tables) {
      if (table.length === 1 && items.some((item) => item.topic === null)) continue;
      for (const name of table) {
        if (!keys.has(name.key)) report(project, design.file, name.line, 'verify', 'maps', `no row of ${document} names the row "${name.text}" of section ${section.number}`);
      }
    }
  }
}

/** A section 6 or 8 of DESIGN with a topic in a row of STP has each of its topics in a row. The topic "Known limits" needs no row. */
function checkTopicItems(project: Project, design: Doc, named: DesignItem[]): void {
  for (const section of sectionNames(design).filter((names) => /^[68](\.|$)/.test(names.number))) {
    const keys = new Set<string>(named.flatMap((item) => (item.section === section.number && item.topic !== null ? [elementName(item.topic)] : [])));
    const topics = section.topics.filter((topic) => topic.key !== TOPIC_WITHOUT_TEST);
    if (!topics.some((topic) => keys.has(topic.key))) continue;
    for (const topic of topics) {
      if (!keys.has(topic.key)) report(project, design.file, topic.line, 'verify', 'maps', `no row of STP.md names the topic "${topic.text}" of section ${section.number}`);
    }
  }
}

/** True if the section has a line of content. "None." is no content. */
function hasContent(doc: Doc, heading: Heading): boolean {
  const lines = range(doc, (item) => item.line === heading.line);
  if (lines === null) return false;
  return doc.lines.slice(lines.from - 1, lines.to).some((line) => line.trim() !== '' && line.trim() !== 'None.');
}

/**
 * Each item of the sections of DESIGN is in a row: the row names the item or a part of it.
 * The items are the numbered subsections of a section. A section with content and with no numbered subsection is one item.
 */
function checkCoverage(project: Project, design: Doc, parents: string[], named: string[], document: string): void {
  const numbered = headings(design).flatMap((heading) => {
    const number = /^(\d+(?:\.\d+)*)\.?\s/.exec(heading.text)?.[1];
    return number === undefined ? [] : [{ number, heading }];
  });
  for (const parent of parents) {
    const subsections = numbered.filter((section) => section.number.startsWith(`${parent}.`));
    const items = subsections.length > 0 ? subsections : numbered.filter((section) => section.number === parent && hasContent(design, section.heading));
    for (const item of items) {
      if (named.some((section) => section === item.number || section.startsWith(`${item.number}.`))) continue;
      report(project, design.file, item.heading.line, 'verify', 'maps', `no row of ${document} names section ${item.number}`);
    }
  }
}

/** The tests that a cell names: each code span, and each ID outside a code span. */
function testsOf(cell: string): string[] {
  const spans = [...cell.matchAll(/`([^`]+)`/g)].map((span) => span[1].trim());
  return [...spans, ...idsIn(cell.replace(/`[^`]*`/g, ''))];
}

/** Each row of STP names an item and its tests. Each requirement, UI entry and scenario is in a row. */
function checkTestRows(project: Project, stp: Doc): void {
  const numbers = sectionNumbers(project);
  const named = new Set<string>();
  const items: DesignItem[] = [];
  for (const row of itemRows(stp)) {
    if (row.item === '' || /^\[.*\]$/.test(row.item)) continue;
    const item = designItem(row.item);
    const id = idsIn(row.item).find((found) => found === row.item && /^(REQ|UI|QAS)-\d/.test(found));
    if (id === undefined && (item === null || !/^[689](\.|$)/.test(item.section))) {
      report(project, stp.file, row.line, 'error', 'maps', `the item "${row.item}" is no requirement, no UI entry, no scenario and no item of section 6, 8 or 9 of DESIGN.md`);
      continue;
    }
    if (id !== undefined) named.add(id);
    else if (item !== null) {
      items.push(item);
      checkDesignItem(project, stp, row.line, item, numbers);
    }
    if (testsOf(row.tests).length === 0) report(project, stp.file, row.line, 'error', 'maps', `the row of ${row.item} names no test and no open issue`);
  }
  for (const [id, definition] of definedWith(project, ['REQ-', 'UI-', 'QAS-'])) {
    if (!id.startsWith('QAS-OI-') && !named.has(id)) {
      report(project, definition.doc.file, definition.line, 'error', 'maps', `no row of STP.md names ${id}`);
    }
  }
  const design = project.docs.get('DESIGN');
  if (!design) return;
  checkCoverage(project, design, ['6.1', '6.2', '8'], items.map((item) => item.section), 'STP.md');
  checkRowItems(project, design, items, 'STP.md');
  checkTopicItems(project, design, items);
}

/** A bold label "Not implemented", with the colon inside or outside the bold text. */
const NOT_IMPLEMENTED_LABEL = /\*\*Not implemented:?\*\*/i;
/** A statement that a part has no code: "not implemented", "no … is implemented" in one sentence, "has no code". */
const NO_CODE = /\bnot (?:yet )?implemented\b|\bno\b[^.;:]*\bis implemented\b|\b(?:has|have) no code\b/i;

/** DESIGN has no line with the label "Not implemented", and no open issue whose subject is code that is missing. */
function checkDesignState(project: Project): void {
  for (const doc of project.design) {
    for (const [index, line] of doc.lines.entries()) {
      if (!doc.code[index] && NOT_IMPLEMENTED_LABEL.test(line)) {
        report(project, doc.file, index + 1, 'error', 'skeleton', 'DESIGN does not state what is implemented: remove the line "Not implemented"');
      }
    }
  }
  for (const [id, definition] of definedWith(project, ['DESIGN-OI-'])) {
    if (NO_CODE.test(definition.doc.lines[definition.line - 1])) {
      report(project, definition.doc.file, definition.line, 'verify', 'skeleton', `check that ${id} is no missing implementation: an open issue of DESIGN is a part with no design, or a design that needs an update`);
    }
  }
}

/** TRACE of a service SDD names the items of sections 6 and 8 of DESIGN. */
function checkServiceTrace(project: Project, trace: Doc, places: Table): void {
  const numbers = sectionNumbers(project);
  const items: DesignItem[] = [];
  for (const row of places.rows) {
    const text = unmarked(row.cells[0] ?? '');
    if (text === '' || /^\[.*\]$/.test(text)) continue;
    const item = designItem(text);
    if (item === null || !/^[68](\.|$)/.test(item.section)) {
      report(project, trace.file, row.line, 'error', 'maps', `the item "${text}" of TRACE.md is no item of section 6 or 8 of DESIGN.md`);
      continue;
    }
    items.push(item);
    checkDesignItem(project, trace, row.line, item, numbers);
  }
  const design = project.docs.get('DESIGN');
  if (!design) return;
  checkCoverage(project, design, ['6.1', '6.2', '8'], items.map((item) => item.section), 'TRACE.md');
  checkRowItems(project, design, items, 'TRACE.md');
}

/** A key flow is a sequence diagram or a state diagram. */
function checkFlows(project: Project): void {
  for (const [id, definition] of definedWith(project, ['KF-'])) {
    const doc = definition.doc;
    const lines = range(doc, (heading) => heading.line === definition.line);
    if (!lines) continue;
    const types = doc.blocks.filter((block) => block.language === 'mermaid' && block.line >= lines.from && block.line <= lines.to).map((block) => typeLine(block.lines));
    const flow = (type: string): boolean => /^(sequenceDiagram|stateDiagram)/.test(type);
    if (!types.some(flow)) report(project, doc.file, definition.line, 'verify', 'paths', `${id} has no sequence diagram and no state diagram`);
    else if (!types.every(flow)) report(project, doc.file, definition.line, 'verify', 'paths', `${id} has a diagram that is no sequence diagram and no state diagram`);
  }
}

/** The items of a cell or a line: the parts between the commas that are not in a code span and not in parentheses. */
function items(text: string): string[] {
  const found: string[] = [];
  let depth = 0;
  let code = false;
  let item = '';
  for (const char of text) {
    if (char === '`') code = !code;
    else if (!code && char === '(') depth += 1;
    else if (!code && char === ')') depth = Math.max(0, depth - 1);
    if (char === ',' && !code && depth === 0) {
      found.push(item);
      item = '';
    } else item += char;
  }
  return [...found, item].map((part) => part.trim()).filter((part) => part !== '');
}

/** The names that sections 3 to 6 of DESIGN give: the elements, the operations, the interfaces and the headings of section 6. */
function designNames(project: Project, design: Doc): Set<string> {
  const names = new Set<string>();
  for (const number of ['3', '4', '5', '6']) for (const name of namesIn(design, sectionRange(design, number))) names.add(name);
  for (const doc of project.design) {
    if (doc !== design) for (const name of namesIn(doc, { from: 1, to: doc.lines.length })) names.add(name);
  }
  const interfaces = sectionRange(design, '6');
  if (interfaces === null) return names;
  for (const row of rows(design, interfaces)) for (const cell of row.cells.slice(0, 2)) names.add(elementName(plain(cell)));
  for (const heading of headings(design)) {
    if (heading.line >= interfaces.from && heading.line <= interfaces.to) names.add(elementName(plain(heading.text).replace(/^\d+(\.\d+)*\.?\s+/, '')));
  }
  for (let line = interfaces.from; line <= interfaces.to; line += 1) {
    if (!design.code[line - 1]) for (const span of design.lines[line - 1].matchAll(/`([^`]+)`/g)) names.add(span[1].trim().toLowerCase());
  }
  return names;
}

/** True if the item is an ID, a section of DESIGN, `none` or a name of sections 3 to 6 of DESIGN. */
function knownItem(item: string, names: Set<string>): boolean {
  const text = plain(item);
  if (EMPTY_CELL.test(text) || idsIn(item).length > 0 || /\bDESIGN\s+\d/.test(item) || /^none$/i.test(text)) return true;
  if (/[A-Za-z0-9_-]+:[A-Z]+-\d+/.test(item)) return true;
  const spans = [...item.matchAll(/`([^`]+)`/g)].map((span) => span[1].trim().toLowerCase());
  const parts = [text, text.split(':')[0], text.split('(')[0]].map(elementName);
  return [...spans, ...parts].some((name) => name !== '' && names.has(name));
}

const PLACEHOLDER = /\[[^\]]+\](?!\()/;
const FLOW_LINK = /\*\*Story(?:, requirements or operations| or requirements):\*\*\s*(.*)$/;

/** Each item that a key flow names is an ID, a section or a name of DESIGN. */
function checkItems(project: Project): void {
  const design = project.docs.get('DESIGN');
  if (!design) return;
  const names = designNames(project, design);
  // An item with a colon has a detail, e.g. `DESIGN 8.3: the keys, the defaults`. The parts after it continue the detail.
  const unknown = (text: string): string[] => {
    if (PLACEHOLDER.test(text)) return [];
    const found: string[] = [];
    let detail = false;
    for (const item of items(text)) {
      if (!detail && !knownItem(item, names)) found.push(plain(item));
      detail ||= item.replace(/`[^`]*`/g, '').includes(':');
    }
    return found;
  };
  const ending = 'it is no ID, no section and no name of sections 3 to 6 of DESIGN.md';
  for (const [id, definition] of definedWith(project, ['KF-'])) {
    const lines = range(definition.doc, (heading) => heading.line === definition.line);
    const link = lines ? definition.doc.lines.slice(lines.from - 1, lines.to).map((line) => FLOW_LINK.exec(line)?.[1]).find((text) => text !== undefined) : undefined;
    for (const item of unknown(link ?? '')) report(project, definition.doc.file, definition.line, 'verify', 'maps', `${id} names "${item}": ${ending}`);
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
          if (!relation.utility && !relation.external && !relation.dependency && relation.from !== relation.to) relations.push({ from: relation.from, to: relation.to, line: block.line + relation.line });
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
    if (/^TRACE-OI-\d+$/.test(module)) {
      report(project, trace.file, row.line, 'verify', 'files', `${plain(row.cells[0] ?? '')} is not implemented: ${module}`);
      continue;
    }
    if (libraryOf(row.cells[3] ?? '') !== null) continue;
    if (!EMPTY_CELL.test(module) && locate(folders, module) === null) {
      report(project, trace.file, row.line, 'error', 'files', `the module ${module} does not exist`);
    }
  }
}

/** Each path of a test of STP exists. The name of a test function is literal in its file. */
function checkTestFiles(project: Project, folders: string[]): void {
  const stp = project.docs.get('STP');
  if (!stp) return;
  const seen = new Set<string>();
  for (const row of itemRows(stp)) {
    for (const test of testsOf(row.tests)) {
      if (seen.has(test) || idsIn(test).some((id) => id === test)) continue;
      seen.add(test);
      const [path, ...names] = test.split('::');
      if (path.includes('*')) continue;
      const file = locate(folders, path);
      if (file === null) {
        report(project, stp.file, row.line, 'error', 'files', `the test path ${path} does not exist`);
        continue;
      }
      if (names.length === 0 || !statSync(file).isFile()) continue;
      const name = names[names.length - 1].replace(/[[(].*$/, '').trim();
      const parts = name.split(/\s+[/>]\s+/).filter((part) => part !== '');
      const text = readFileSync(file, 'utf-8');
      if (parts.some((part) => !text.includes(part))) {
        report(project, stp.file, row.line, 'verify', 'files', `the name of the test ${name} is not literal in ${path}`);
      }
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
  checkOtherProjects(project);
  checkLogStatements(project);
  checkDesignState(project);
  checkTerms(project);
  checkMaps(project);
  checkFlows(project);
  checkItems(project);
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
