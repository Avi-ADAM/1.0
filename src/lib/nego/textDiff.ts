/**
 * What changed between two versions of a text, word by word — pure.
 *
 * The negotiation screens draw the result as elements (`WordDiff.svelte`), never
 * as HTML: the words are a member's, and a diff built as a string let them run as
 * markup.
 */

export type DiffPart = { op: 'same' | 'add' | 'del'; text: string };

const BLOCK_END = /<\/(p|div|li|h[1-6]|blockquote|ul|ol)>|<br\s*\/?>/gi;
const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: ' ' };

/** Strapi blocks (`[{ type, children }]`) as text, one block a line. */
function blocksText(node: any): string {
  if (Array.isArray(node)) return node.map(blocksText).join('\n');
  if (typeof node?.text === 'string') return node.text;
  return Array.isArray(node?.children) ? node.children.map(blocksText).join(node.type === 'list' ? '\n' : '') : '';
}

/** A description as its words: no tags, one line per paragraph. Unset in any of its forms is ''. */
export function readableText(value: unknown): string {
  if (value == null || value === 'undefined' || value === 'null') return '';
  const raw = Array.isArray(value) ? blocksText(value) : String(value);
  return raw
    .replace(BLOCK_END, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&(#39|[a-z]+);/gi, (all, name) => ENTITIES[name.toLowerCase()] ?? all)
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

/** Words, each with one space after it (the last of a text too, so parts can be joined in any order). */
const words = (s: string): string[] => (s.match(/\n|[^\s]+/g) ?? []).map((w) => (w === '\n' ? w : `${w} `));

/** Past this many word pairs the table is not worth its memory: the middle is shown as replaced. */
const MAX_CELLS = 2_000_000;

function push(out: DiffPart[], op: DiffPart['op'], text: string) {
  if (!text) return;
  const last = out[out.length - 1];
  if (last?.op === op) last.text += text;
  else out.push({ op, text });
}

/** The word without the comma or the full stop that follows it. */
const bare = (w: string): string => w.replace(/(.)[.,;:!?…]+ $/, '$1 ');

/** A comma that came or went does not make its word another word, unless nothing else changed. */
export function diffWords(before: string, after: string): DiffPart[] {
  const parts = diffBy(bare, before, after);
  return parts.some((p) => p.op !== 'same') ? parts : diffBy((w) => w, before, after);
}

function diffBy(key: (w: string) => string, before: string, after: string): DiffPart[] {
  const a = words(before);
  const b = words(after);
  const [ka, kb] = [a.map(key), b.map(key)];
  let head = 0;
  while (head < a.length && head < b.length && ka[head] === kb[head]) head++;
  let tail = 0;
  while (
    tail < a.length - head &&
    tail < b.length - head &&
    ka[a.length - 1 - tail] === kb[b.length - 1 - tail]
  )
    tail++;

  const midA = a.slice(head, a.length - tail);
  const midB = b.slice(head, b.length - tail);
  const same = (i: number, j: number) => ka[head + i] === kb[head + j];
  const out: DiffPart[] = [];
  push(out, 'same', b.slice(0, head).join(''));

  if (midA.length * midB.length > MAX_CELLS) {
    push(out, 'del', midA.join(''));
    push(out, 'add', midB.join(''));
  } else {
    // Longest common run of words: len[i][j] is how many are left in common from there on.
    const w = midB.length + 1;
    const len = new Uint32Array((midA.length + 1) * w);
    for (let i = midA.length - 1; i >= 0; i--)
      for (let j = midB.length - 1; j >= 0; j--)
        len[i * w + j] =
          same(i, j)
            ? len[(i + 1) * w + j + 1] + 1
            : Math.max(len[(i + 1) * w + j], len[i * w + j + 1]);
    let i = 0;
    let j = 0;
    let del = '';
    let add = '';
    // What was taken out is said before what came in its place, however they interleave.
    const flush = () => {
      push(out, 'del', del);
      push(out, 'add', add);
      del = '';
      add = '';
    };
    while (i < midA.length || j < midB.length) {
      if (i < midA.length && j < midB.length && same(i, j)) {
        flush();
        push(out, 'same', midB[j]);
        i++;
        j++;
      } else if (j >= midB.length || (i < midA.length && len[(i + 1) * w + j] >= len[i * w + j + 1])) {
        del += midA[i++];
      } else {
        add += midB[j++];
      }
    }
    flush();
  }

  push(out, 'same', b.slice(b.length - tail).join(''));
  const last = out[out.length - 1];
  if (last?.op === 'same') last.text = last.text.trimEnd();
  return out;
}

/** The changes with a few words around each, for a list where the whole text has no room. */
export function aroundChanges(parts: DiffPart[], keep = 4): DiffPart[] {
  if (!parts.some((p) => p.op !== 'same')) return parts;
  return parts.map((p, i) => {
    if (p.op !== 'same') return p;
    const ws = words(p.text);
    const lead = i > 0 ? keep : 0;
    const trail = i < parts.length - 1 ? keep : 0;
    if (ws.length <= lead + trail + 2) return p;
    const start = ws.slice(0, lead).join('').trimEnd();
    const end = trail ? ws.slice(-trail).join('') : '';
    return { op: 'same', text: `${start}${start ? ' ' : ''}… ${end}` };
  });
}
