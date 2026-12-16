// Checks the syntax of each Mermaid block of Markdown files with the parser of Mermaid.
//   node check-diagrams.ts FILE...
// It prints one line for each block that is not valid, and one line for each file.
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

export interface Diagram {
  /** The line of the first line of the diagram in the file, from 1. */
  line: number;
  text: string;
  /** The block has its end mark. */
  closed: boolean;
}

export interface Problem {
  line: number;
  message: string;
}

/** The Mermaid blocks of a Markdown text. */
export function diagrams(markdown: string): Diagram[] {
  const found: Diagram[] = [];
  let open: { line: number; end: string; mermaid: boolean; lines: string[] } | null = null;
  for (const [index, line] of markdown.split(/\r?\n/).entries()) {
    const fence = /^\s*(`{3,}|~{3,})\s*(\S*)/.exec(line);
    if (open === null) {
      if (fence?.[1] !== undefined) {
        open = { line: index + 2, end: fence[1], mermaid: fence[2] === 'mermaid', lines: [] };
      }
    } else if (fence?.[1]?.startsWith(open.end) && fence[2] === '') {
      if (open.mermaid) found.push({ line: open.line, text: open.lines.join('\n'), closed: true });
      open = null;
    } else {
      open.lines.push(line);
    }
  }
  if (open?.mermaid) found.push({ line: open.line, text: open.lines.join('\n'), closed: false });
  return found;
}

/** The parser of Mermaid. It needs the objects of a browser page. */
async function loadParser(): Promise<(text: string) => Promise<unknown>> {
  const { window } = new JSDOM('<!DOCTYPE html><body></body>');
  Object.assign(globalThis, { window, document: window.document });
  const { default: mermaid } = await import('mermaid');
  mermaid.initialize({ startOnLoad: false });
  return (text) => mermaid.parse(text);
}

const parse = await loadParser();

/** The Mermaid blocks of the text that are not valid. */
export async function problems(markdown: string): Promise<Problem[]> {
  const found: Problem[] = [];
  for (const diagram of diagrams(markdown)) {
    if (!diagram.closed) {
      found.push({ line: diagram.line, message: 'the block has no end' });
      continue;
    }
    try {
      await parse(diagram.text);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      found.push({ line: diagram.line, message: message.split('\n').slice(0, 4).join(' | ') });
    }
  }
  return found;
}

async function main(files: string[]): Promise<number> {
  if (files.length === 0) {
    console.error('Usage: check-diagrams FILE...');
    return 2;
  }
  let failed = 0;
  for (const file of files) {
    const markdown = readFileSync(file, 'utf-8');
    const bad = await problems(markdown);
    for (const problem of bad) console.log(`${file}:${String(problem.line)}: ${problem.message}`);
    console.log(`${file}: ${String(diagrams(markdown).length)} diagrams, ${String(bad.length)} not valid`);
    failed += bad.length;
  }
  return failed > 0 ? 1 : 0;
}

if (import.meta.main) process.exitCode = await main(process.argv.slice(2));
