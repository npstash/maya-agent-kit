// Reads an SDD document: its headings, its tables, its code blocks and its IDs.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface Doc {
  /** The name of the document without `.md`, e.g. `DESIGN`. */
  name: string;
  file: string;
  lines: string[];
  /** True for each line of a code block, with its two fence lines. */
  code: boolean[];
  blocks: Block[];
}

export interface Heading {
  level: number;
  text: string;
  /** The line in the file, from 1. */
  line: number;
}

export interface Row {
  line: number;
  cells: string[];
}

export interface Block {
  /** The line of the first line of the content, from 1. */
  line: number;
  language: string;
  lines: string[];
}

export interface Range {
  /** The first line after the heading, from 1. */
  from: number;
  /** The last line of the section, from 1. */
  to: number;
}

export function parse(name: string, file: string, text: string): Doc {
  const lines = text.split(/\r?\n/);
  const code: boolean[] = [];
  const blocks: Block[] = [];
  let open: { end: string; block: Block } | null = null;
  for (const [index, line] of lines.entries()) {
    const fence = /^\s*(`{3,}|~{3,})\s*(\S*)/.exec(line);
    if (open === null) {
      if (fence) {
        open = { end: fence[1], block: { line: index + 2, language: fence[2], lines: [] } };
        blocks.push(open.block);
      }
      code.push(fence !== null);
    } else {
      code.push(true);
      if (fence && fence[1].startsWith(open.end) && fence[2] === '') open = null;
      else open.block.lines.push(line);
    }
  }
  return { name, file, lines, code, blocks };
}

export function read(folder: string, name: string): Doc | null {
  const file = join(folder, `${name}.md`);
  return existsSync(file) ? parse(name, file, readFileSync(file, 'utf-8')) : null;
}

export function headings(doc: Doc): Heading[] {
  const found: Heading[] = [];
  for (const [index, line] of doc.lines.entries()) {
    if (doc.code[index]) continue;
    const match = /^(#{1,6})\s+(.*?)\s*$/.exec(line);
    if (match) found.push({ level: match[1].length, text: match[2], line: index + 1 });
  }
  return found;
}

/** The number of the top-level section that holds the line, e.g. `7`. Empty if it has none. */
export function sectionOf(doc: Doc, line: number): string {
  let number = '';
  for (const heading of headings(doc)) {
    if (heading.line > line) break;
    if (heading.level === 2) number = /^(\d+)\./.exec(heading.text)?.[1] ?? '';
  }
  return number;
}

/** The lines of the first section whose heading the function accepts. */
export function range(doc: Doc, accept: (heading: Heading) => boolean): Range | null {
  const all = headings(doc);
  const at = all.findIndex(accept);
  if (at < 0) return null;
  const next = all.slice(at + 1).find((heading) => heading.level <= all[at].level);
  return { from: all[at].line + 1, to: next ? next.line - 1 : doc.lines.length };
}

export function cells(line: string): string[] {
  const parts = line.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/);
  return parts.map((part) => part.trim());
}

/** The data rows of the tables in the lines: no header row and no separator row. */
export function rows(doc: Doc, lines: Range): Row[] {
  const found: Row[] = [];
  let inTable = 0;
  for (let line = lines.from; line <= lines.to; line += 1) {
    const text = doc.lines[line - 1];
    if (doc.code[line - 1] || !text.trim().startsWith('|')) {
      inTable = 0;
      continue;
    }
    inTable += 1;
    if (inTable > 2) found.push({ line, cells: cells(text) });
  }
  return found;
}

export interface TableBlock {
  /** The cells of the header row. */
  header: string[];
  rows: Row[];
}

/** The tables in the lines, each with its header row and its data rows. */
export function tables(doc: Doc, lines: Range): TableBlock[] {
  const found: TableBlock[] = [];
  let inTable = 0;
  for (let line = lines.from; line <= lines.to; line += 1) {
    const text = doc.lines[line - 1];
    if (doc.code[line - 1] || !text.trim().startsWith('|')) {
      inTable = 0;
      continue;
    }
    inTable += 1;
    if (inTable === 1) found.push({ header: cells(text), rows: [] });
    else if (inTable > 2) found[found.length - 1].rows.push({ line, cells: cells(text) });
  }
  return found;
}

const ID = /(?<![A-Za-z0-9_-])(?<![A-Za-z0-9_]:)(?:REQ-\d+[a-z]?|UI-\d+|QAS-\d+|DC-\d+|AC-\d+|KF-\d+|(?:PRD|SRS|QAS|DESIGN|TRACE|STP)-OI-\d+|[SDCM]-\d+)(?![A-Za-z0-9_])/g;

/** The IDs of SDD entries in the text. An ID after the name of a project and a colon is an ID of an other project: it is not read. */
export function idsIn(text: string): string[] {
  return text.match(ID) ?? [];
}

/** The IDs that the line refers to: no ID in the target of a link and no ID in a code span with a path. */
export function referredIds(line: string): string[] {
  return idsIn(line.replace(/\]\([^)]*\)/g, ']').replace(/`[^`]*`/g, (span) => (span.includes('/') ? '' : span)));
}

/** The name of the document that defines the ID. */
export function owner(id: string): string {
  const issue = /^([A-Z]+)-OI-/.exec(id);
  if (issue) return issue[1];
  if (/^(REQ|UI)-/.test(id)) return 'SRS';
  if (id.startsWith('QAS-')) return 'QAS';
  if (/^(DC|AC|KF)-/.test(id)) return 'DESIGN';
  if (id.startsWith('M-')) return 'STP';
  return 'PRD';
}

/** The text of a table cell or a label without Markdown marks. */
export function plain(text: string): string {
  return text.replace(/[`*[\]]/g, '').trim();
}
