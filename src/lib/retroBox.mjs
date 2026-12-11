// Sätteri hast plugin: the closing 「这一篇的错和对」 blockquote of a post
// (`> **这一篇的错和对**` followed by a list of ❌ / ✅ items) becomes a two-column
// card: 走错的 on one side, 做对的 on the other. The Markdown source stays as is.
// Anything that does not match that exact shape is left as an ordinary quote.
// The card's title is an h2 with a fixed id. Astro collects headings after user plugins and
// keeps existing ids, so the table of contents lists the card exactly when it was built.

export const retroTitles = {
  '这一篇的错和对': { lang: 'zh', note: '每篇结尾都记一笔', bad: '走错的', good: '做对的' },
  'What I got wrong and right': { lang: 'en', note: 'A note at the end of every post', bad: 'Went wrong', good: 'Went right' },
};
// Slugged heading ids are lower-case, so this never collides with a heading such as "## Retro".
export const retroId = 'Retro';
const marks = { '❌': 'bad', '✅': 'good' };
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

/** Build the card for a retro blockquote, or return undefined when the structure differs. */
export function retroCard(blockquote) {
  const [head, list, ...rest] = blockquote.children.filter(child => !ws(child));
  if (rest.length || head?.tagName !== 'p' || list?.tagName !== 'ul') return;
  const strong = head.children.filter(child => !ws(child));
  if (strong.length !== 1 || strong[0].tagName !== 'strong') return;
  const labels = retroLabels(textOf(strong[0]));
  if (!labels) return;
  const columns = { bad: [], good: [] };
  for (const item of list.children.filter(child => !ws(child))) {
    const content = itemBlocks(item);
    const first = content[0]?.tagName === 'p' ? content[0].children[0] : undefined;
    const mark = first?.type === 'text' && Object.keys(marks).find(m => first.value.trimStart().startsWith(m));
    if (!mark) return;
    first.value = first.value.trimStart().slice(mark.length).replace(/^[\s️]+/, '');
    columns[marks[mark]].push(...content);
  }
  if (!columns.bad.length && !columns.good.length) return;
  const column = (kind, glyph) => el('div', { className: ['retro-col', kind] }, [
    el('span', { className: ['retro-label'] }, [el('i', { ariaHidden: 'true' }, [text(glyph)]), text(labels[kind])]),
    ...columns[kind],
  ]);
  return el('aside', { className: ['retro'], ariaLabelledby: retroId, lang: labels.lang === 'zh' ? 'zh-CN' : 'en' }, [
    el('header', {}, [el('h2', { id: retroId }, [text(textOf(strong[0]).trim())]), el('span', {}, [text(labels.note)])]),
    el('div', { className: ['retro-cols'] }, [column('bad', '✕'), column('good', '✓')].filter((_, i) => [columns.bad, columns.good][i].length)),
  ]);
}

export function retroBox() {
  return {
    name: 'bytedesk-retro-box',
    element: {
      filter: ['blockquote'],
      visit(node, ctx) {
        const card = retroCard(node);
        if (card) ctx.replaceNode(node, card);
      },
    },
  };
}
