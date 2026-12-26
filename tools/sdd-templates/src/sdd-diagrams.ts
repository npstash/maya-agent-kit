// Reads the relations of a Mermaid flowchart and the messages of a Mermaid sequence diagram.

export interface Relation {
  from: string;
  to: string;
  /** The line in the diagram, from 0. */
  line: number;
  /** One of the two nodes has the class `utility`. */
  utility: boolean;
  /** The two nodes have the class `external`. */
  external: boolean;
  /** The arrow is dotted: a dependency, not communication. */
  dependency: boolean;
}

export interface Flowchart {
  /** The names of the nodes and of the subgraphs. */
  elements: string[];
  relations: Relation[];
  /** For each subgraph with a part: the names of the nodes and the subgraphs directly inside it. */
  parts: Map<string, string[]>;
}

export interface Participant {
  name: string;
  line: number;
}

export interface Sequence {
  participants: Participant[];
  messages: { from: string; to: string; line: number }[];
}

interface Node {
  id: string;
  label: string | null;
  /** The class that the node has in this statement. Empty if it has none. */
  cls: string;
  end: number;
}

/** The name of an element as the check compares it: the first line of the label, no marks, no punctuation at the end, lower case. */
export function elementName(label: string): string {
  const first = label.split(/<br\s*\/?>/i)[0];
  return first
    .replace(/<[^>]*>/g, '')
    .replace(/["`*]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[\s:;,.]+$/, '')
    .toLowerCase();
}

// The index of the first line after the front matter of a diagram. 0 if the diagram has none.
function bodyStart(lines: string[]): number {
  const first = lines.findIndex((line) => line.trim() !== '');
  if (first < 0 || lines[first].trim() !== '---') return 0;
  const end = lines.findIndex((line, index) => index > first && line.trim() === '---');
  return end < 0 ? 0 : end + 1;
}

/** The first line of the diagram that is not front matter, a comment or a directive. It gives the type. */
export function typeLine(lines: string[]): string {
  const from = bodyStart(lines);
  return lines.find((line, index) => index >= from && line.trim() !== '' && !line.trim().startsWith('%%'))?.trim() ?? '';
}

// The index after the bracket that closes the shape which starts at `at`. -1 if the shape has no end.
function shapeEnd(text: string, at: number): number {
  let depth = text[at] === '>' ? 1 : 0;
  let quoted = false;
  for (let index = text[at] === '>' ? at + 1 : at; index < text.length; index += 1) {
    const char = text[index];
    if (char === '"') quoted = !quoted;
    else if (!quoted && '[({'.includes(char)) depth += 1;
    else if (!quoted && '])}'.includes(char)) {
      depth -= 1;
      if (depth === 0) return index + 1;
    }
  }
  return -1;
}

// The marks that open a node shape, each with the marks that close it. A longer mark is before a shorter one with the same start.
const SHAPES: { open: string; close: string[] }[] = [
  { open: '(((', close: [')))'] },
  { open: '((', close: ['))'] },
  { open: '([', close: ['])'] },
  { open: '(', close: [')'] },
  { open: '[[', close: [']]'] },
  { open: '[(', close: [')]'] },
  { open: '[/', close: ['/]', '\\]'] },
  { open: '[\\', close: ['/]', '\\]'] },
  { open: '[', close: [']'] },
  { open: '{{', close: ['}}'] },
  { open: '{', close: ['}'] },
  { open: '>', close: [']'] },
];

// The label of a node shape: the text without the marks of the shape. A slash that is no mark of the shape stays in the label.
function shapeLabel(shape: string): string {
  for (const { open, close } of SHAPES) {
    const end = close.find((mark) => shape.endsWith(mark));
    if (shape.startsWith(open) && end !== undefined && shape.length >= open.length + end.length) return shape.slice(open.length, shape.length - end.length);
  }
  return shape.slice(1, -1);
}

function readNode(text: string, at: number): Node | null {
  const start = /^\s*([A-Za-z0-9_]+(?:-[A-Za-z0-9_]+)*)/.exec(text.slice(at));
  if (!start) return null;
  let end = at + start[0].length;
  let label: string | null = null;
  if (end < text.length && '[({>'.includes(text[end])) {
    const close = shapeEnd(text, end);
    if (close < 0) return null;
    label = shapeLabel(text.slice(end, close));
    end = close;
  }
  const cls = /^:::([A-Za-z0-9_-]+)/.exec(text.slice(end));
  if (cls) end += cls[0].length;
  return { id: start[1], label, cls: cls?.[1] ?? '', end };
}

function readGroup(text: string, at: number): { nodes: Node[]; end: number } | null {
  const nodes: Node[] = [];
  let end = at;
  for (;;) {
    const node = readNode(text, end);
    if (!node) return nodes.length > 0 ? { nodes, end } : null;
    nodes.push(node);
    end = node.end;
    const more = /^\s*&/.exec(text.slice(end));
    if (!more) return { nodes, end };
    end += more[0].length;
  }
}

// The start of an arrow, with the mark of a second head.
const HEAD = String.raw`^\s*(?:<|[ox](?=[-=]))?`;
// The text of an arrow: a text in quotes, or a text with no quote and no pipe.
const TEXT = String.raw`(?:"[^"]*"|[^|"]*?)`;

const ARROWS: RegExp[] = [
  new RegExp(String.raw`${HEAD}--(?:\s+(?!-)|(?![-\s>ox]))${TEXT}\s*--+[>ox]?`),
  new RegExp(String.raw`${HEAD}-\.(?![-.])\s*${TEXT}\s*\.-+[>ox]?`),
  new RegExp(String.raw`${HEAD}==(?:\s+(?!=)|(?![=\s>ox]))${TEXT}\s*==+[>ox]?`),
  new RegExp(String.raw`${HEAD}(?:--+|==+|-\.+-)[>ox]?(?:\s*\|[^|]*\|)?`),
];

// The start of a dotted arrow. A dot in the text of an other arrow is no dotted arrow.
const DOTTED = /^\s*(?:<|[ox])?-\./;

const NO_RELATION = /^(?:(?:flowchart|graph)(?:-elk)?(?:\s+[A-Za-z]{2})?\s*;?$|(?:direction|classDef|style|linkStyle|click)\s)/;

export function flowchart(lines: string[]): Flowchart {
  const labels = new Map<string, string>();
  const utility = new Set<string>();
  const external = new Set<string>();
  const marked = (cls: string): Set<string> | null => (cls === 'utility' ? utility : cls === 'external' ? external : null);
  const inside = new Map<string, Set<string>>();
  const open: string[] = [];
  const pairs: { from: string; to: string; line: number; dotted: boolean }[] = [];
  const part = (id: string): void => {
    const parent = open.at(-1);
    if (parent === undefined || parent === id) return;
    const ids = inside.get(parent) ?? new Set<string>();
    ids.add(id);
    inside.set(parent, ids);
  };
  const note = (node: Node): void => {
    if (node.label !== null) labels.set(node.id, node.label);
    else if (!labels.has(node.id)) labels.set(node.id, node.id);
    marked(node.cls)?.add(node.id);
    part(node.id);
  };
  const start = bodyStart(lines);
  for (const [index, raw] of lines.entries()) {
    const text = raw.replace(/%%.*$/, '').trim();
    if (index < start || text === '' || NO_RELATION.test(text)) continue;
    if (/^end\s*;?$/.test(text)) {
      open.pop();
      continue;
    }
    const subgraph = /^subgraph\s+([A-Za-z0-9_-]+)\s*(?:\[(.+)\])?\s*$/.exec(text) ?? /^subgraph\s+((.+))$/.exec(text);
    if (subgraph) {
      labels.set(subgraph[1], subgraph[2] ?? subgraph[1]);
      part(subgraph[1]);
      open.push(subgraph[1]);
      continue;
    }
    const cls = /^class\s+([A-Za-z0-9_,\s-]+?)\s+([A-Za-z0-9_-]+)\s*;?$/.exec(text);
    if (cls) {
      for (const id of cls[1].split(',')) marked(cls[2])?.add(id.trim());
      continue;
    }
    let group = readGroup(text, 0);
    while (group) {
      group.nodes.forEach(note);
      const rest = text.slice(group.end);
      const arrow = ARROWS.map((pattern) => pattern.exec(rest)).find((match) => match !== null);
      const next = readGroup(text, group.end + (arrow ?? /^\s*;/.exec(rest) ?? [rest])[0].length);
      if (arrow && next) for (const from of group.nodes) for (const to of next.nodes) pairs.push({ from: from.id, to: to.id, line: index, dotted: DOTTED.test(arrow[0]) });
      group = next;
    }
  }
  const name = (id: string): string => elementName(labels.get(id) ?? id);
  return {
    elements: [...labels.values()].map(elementName),
    relations: pairs.map((pair) => ({
      from: name(pair.from),
      to: name(pair.to),
      line: pair.line,
      utility: utility.has(pair.from) || utility.has(pair.to),
      external: external.has(pair.from) && external.has(pair.to),
      dependency: pair.dotted,
    })),
    parts: new Map<string, string[]>([...inside.entries()].map(([id, ids]) => [name(id), [...ids].map(name)])),
  };
}

const NO_MESSAGE = /^(loop|alt|else|opt|par|and|critical|option|break|rect|note|activate|deactivate|box|title|end|autonumber|links?|destroy)\b/i;
const MESSAGE = /^(.+?)\s*(?:<<-->>|<<->>|-->>|->>|--x|-x|--\)|-\)|-->|->)\s*[+-]?\s*(.+?)\s*:/;

export function sequence(lines: string[]): Sequence {
  const alias = new Map<string, string>();
  const participants: Participant[] = [];
  const known = new Set<string>();
  const messages: { from: string; to: string; line: number }[] = [];
  const add = (name: string, line: number): void => {
    if (known.has(name)) return;
    known.add(name);
    participants.push({ name, line });
  };
  const start = bodyStart(lines);
  const statements = lines.flatMap((raw, index) => (index < start ? [] : raw.replace(/%%.*$/, '').split(';').map((part) => ({ index, part }))));
  for (const { index, part } of statements) {
    const text = part.trim().replace(/^create\s+/, '');
    const declared = /^(?:participant|actor)\s+(.+?)(?:\s+as\s+(.+))?$/.exec(text);
    if (declared) {
      const name = elementName(declared[2] ?? declared[1]);
      alias.set(declared[1].trim(), name);
      add(name, index);
      continue;
    }
    if (text === '' || text.startsWith('sequenceDiagram') || NO_MESSAGE.test(text)) continue;
    const message = MESSAGE.exec(text);
    if (!message) continue;
    const from = alias.get(message[1].trim()) ?? elementName(message[1]);
    const to = alias.get(message[2].trim()) ?? elementName(message[2]);
    add(from, index);
    add(to, index);
    messages.push({ from, to, line: index });
  }
  return { participants, messages };
}
