// Sätteri hast plugin: the closing 「这一篇的错和对」 blockquote of a post
// (`> **这一篇的错和对**` followed by a list of ❌ / ✅ items) becomes a titled list whose emoji are drawn as
// plain cross and tick marks in the text colour. The Markdown source stays as is, and so does the item order.
// Anything that does not match that exact shape is left as an ordinary quote.

export const retroTitles = {
  '这一篇的错和对': { lang: 'zh-CN', bad: '错', good: '对' },
  'What I got wrong and right': { lang: 'en', bad: 'Wrong', good: 'Right' },
};
// Slugged heading ids are lower-case, so this never collides with a heading such as "## Retro".
export const retroId = 'Retro';
const marks = { '❌': ['bad', 'M2 11l10 10M12 11L2 21'], '✅': ['good', 'M1.5 16.5l4 4.5 7-10'] };
const blocks = new Set(['p', 'ul', 'ol', 'blockquote', 'pre', 'table', 'figure', 'hr', 'div', 'h3', 'h4', 'h5', 'h6']);
const ws = node => node.type === 'text' && !node.value.trim();
const el = (tagName, properties, children) => ({ type: 'element', tagName, properties, children });
const text = value => ({ type: 'text', value });
// Visited nodes carry arena bookkeeping; copy them into plain hast before reusing.
const plain = node => node.type === 'element'
  ? el(node.tagName, { ...node.properties }, node.children.map(plain))
  : { type: node.type, value: node.value };
const textOf = node => node.type === 'text' ? node.value : node.children ? node.children.map(textOf).join('') : '';

/** The label set for a retro title, or undefined. */
export function retroLabels(title) {
  return retroTitles[title.trim().replace(/[:：]$/, '')];
}

/** An item's content as blocks: runs of inline content become paragraphs, block children (a nested list) stay blocks. */
function itemBlocks(item) {
  const out = [];
  let paragraph;
  for (const child of item.children.map(plain)) {
    if (child.type === 'element' && blocks.has(child.tagName)) { out.push(child); paragraph = undefined; }
    else if (paragraph) paragraph.children.push(child);
    else if (!ws(child)) out.push(paragraph = el('p', {}, [child]));
  }
  // Drop the line break Markdown leaves before a nested block.
  for (const node of out) { const last = node.tagName === 'p' && node.children.at(-1); if (last?.type === 'text') last.value = last.value.trimEnd(); }
  return out;
}

/** Build the list for a retro blockquote, or return undefined when the structure differs. */
export function retroList(blockquote) {
  const [head, list, ...rest] = blockquote.children.filter(child => !ws(child));
  if (rest.length || head?.tagName !== 'p' || list?.tagName !== 'ul') return;
  const strong = head.children.filter(child => !ws(child));
  if (strong.length !== 1 || strong[0].tagName !== 'strong') return;
  const labels = retroLabels(textOf(strong[0]));
  if (!labels) return;
  const items = [];
  for (const item of list.children.filter(child => !ws(child))) {
    const content = itemBlocks(item);
    const first = content[0]?.tagName === 'p' ? content[0].children[0] : undefined;
    const mark = first?.type === 'text' && Object.keys(marks).find(m => first.value.trimStart().startsWith(m));
    if (!mark) return;
    first.value = first.value.trimStart().slice(mark.length).replace(/^[\s\uFE0F]+/, '');
    const [kind, path] = marks[mark];
    items.push(el('li', {}, [
      el('svg', { viewBox: '0 0 14 32', role: 'img', ariaLabel: labels[kind] }, [el('path', { d: path, fill: 'none', stroke: 'currentColor', strokeWidth: '1.5' }, [])]),
      el('div', {}, content),
    ]));
  }
  if (!items.length) return;
  return el('aside', { className: ['retro'], ariaLabelledby: retroId, lang: labels.lang }, [
    el('p', { id: retroId, className: ['retro-title'] }, [text(textOf(strong[0]).trim())]),
    el('ul', {}, items),
  ]);
}

export function retroBox() {
  return {
    name: 'bytedesk-retro-box',
    element: {
      filter: ['blockquote'],
      visit(node, ctx) {
        const list = retroList(node);
        if (list) ctx.replaceNode(node, list);
      },
    },
  };
}
