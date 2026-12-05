/**
 * Turns numeric citation markers in research articles into superscript links:
 * "[1]", "[2,3]" and "[4-6]" become links to #ref-1, #ref-2 … in the reference list.
 * Only runs on files under content/research, and leaves code and link text alone.
 */
const MARKER = /\s?\[(\d{1,3}(?:\s*[-,]\s*\d{1,3})*)\]/g;
const SKIP = new Set(['link', 'linkReference', 'code', 'inlineCode', 'html', 'definition', 'image']);

const link = (n) => `<a href="#ref-${n}" aria-label="Reference ${n}">${n}</a>`;

function render(list) {
  const parts = list.split(',').map((part) => {
    const [from, to] = part.split('-').map((v) => Number(v.trim()));
    if (to === undefined || Number.isNaN(to)) return link(from);
    return to - from === 1 ? `${link(from)}, ${link(to)}` : `${link(from)}-${link(to)}`;
  });
  return `<sup class="cite">${parts.join(', ')}</sup>`;
}

function split(value) {
  const out = [];
  let last = 0;
  for (const match of value.matchAll(MARKER)) {
    if (match.index > last) out.push({ type: 'text', value: value.slice(last, match.index) });
    out.push({ type: 'html', value: render(match[1]) });
    last = match.index + match[0].length;
  }
  if (!out.length) return null;
  if (last < value.length) out.push({ type: 'text', value: value.slice(last) });
  return out;
}

function walk(node) {
  if (!Array.isArray(node.children) || SKIP.has(node.type)) return;
  const next = [];
  for (const child of node.children) {
    if (child.type === 'text') {
      const pieces = split(child.value);
      if (pieces) next.push(...pieces);
      else next.push(child);
    } else {
      walk(child);
      next.push(child);
    }
  }
  node.children = next;
}

export default function remarkCite() {
  return (tree, file) => {
    const path = String(file?.path ?? file?.history?.[0] ?? '').replace(/\\/g, '/');
    if (!path.includes('/content/research/')) return;
    walk(tree);
  };
}
