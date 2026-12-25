// Reads the relations of a Mermaid flowchart and the messages of a Mermaid sequence diagram.

export interface Relation {
  from: string;
  to: string;
  /** The line in the diagram, from 0. */
  line: number;
  /** One of the two nodes has the class `utility`. */
  utility: boolean;
}

export interface Flowchart {
  /** The names of the nodes and of the subgraphs. */
  elements: string[];
  relations: Relation[];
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
  utility: boolean;
  end: number;
}

/** The name of an element as the check compares it: the first line of the label, no marks, lower case. */
export function elementName(label: string): string {
  const first = label.split(/<br\s*\/?>/i)[0];
  return first
    .replace(/<[^>]*>/g, '')
    .replace(/["`*]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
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

function readNode(text: string, at: number): Node | null {
  const start = /^\s*([A-Za-z0-9_]+)/.exec(text.slice(at));
  if (!start) return null;
  let end = at + start[0].length;
  let label: string | null = null;
  if (end < text.length && '[({>'.includes(text[end])) {
    const close = shapeEnd(text, end);
    if (close < 0) return null;
    label = text.slice(end, close).replace(/^[[({>/\\]+/, '').replace(/[\])}/\\]+$/, '');
    end = close;
  }
  const cls = /^:::([A-Za-z0-9_-]+)/.exec(text.slice(end));
  if (cls) end += cls[0].length;
  return { id: start[1], label, utility: cls?.[1] === 'utility', end };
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

const ARROWS: RegExp[] = [
  /^\s*<?--\s+(?!-)[^|]*?\s+--+[>ox]?/,
  /^\s*<?-\.\s+[^|]*?\s+\.-+[>ox]?/,
  /^\s*<?==\s+(?!=)[^|]*?\s+==+[>ox]?/,
  /^\s*<?(?:--+|==+|-\.+-)[>ox]?(?:\s*\|[^|]*\|)?/,
];

const NO_RELATION = /^(flowchart|graph|end\b|direction\b|classDef\b|style\b|linkStyle\b|click\b)/;

export function flowchart(lines: string[]): Flowchart {
  const labels = new Map<string, string>();
  const utility = new Set<string>();
  const pairs: { from: string; to: string; line: number }[] = [];
  const note = (node: Node): void => {
    if (node.label !== null) labels.set(node.id, node.label);
    else if (!labels.has(node.id)) labels.set(node.id, node.id);
    if (node.utility) utility.add(node.id);
  };
  for (const [index, raw] of lines.entries()) {
    const text = raw.replace(/%%.*$/, '').trim();
    if (text === '' || NO_RELATION.test(text)) continue;
    const subgraph = /^subgraph\s+([A-Za-z0-9_]+)\s*(?:\[(.+)\])?\s*$/.exec(text) ?? /^subgraph\s+((.+))$/.exec(text);
    if (subgraph) {
      labels.set(subgraph[1], subgraph[2] ?? subgraph[1]);
      continue;
    }
    const cls = /^class\s+([A-Za-z0-9_,\s]+?)\s+([A-Za-z0-9_-]+)\s*;?$/.exec(text);
    if (cls) {
      if (cls[2] === 'utility') for (const id of cls[1].split(',')) utility.add(id.trim());
      continue;
    }
    let group = readGroup(text, 0);
    while (group) {
      group.nodes.forEach(note);
      const rest = text.slice(group.end);
      const arrow = ARROWS.map((pattern) => pattern.exec(rest)).find((match) => match !== null);
      if (!arrow) break;
      const next = readGroup(text, group.end + arrow[0].length);
      if (!next) break;
      for (const from of group.nodes) for (const to of next.nodes) pairs.push({ from: from.id, to: to.id, line: index });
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
    })),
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
  for (const [index, raw] of lines.entries()) {
    const text = raw.replace(/%%.*$/, '').trim().replace(/^create\s+/, '');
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
