// Sätteri hast plugin for travel posts: every `##` section becomes one cell of a timeline. Left the heading with the city
// and date of the stop of that name (「首尔 · 10 月 29 日」), right all its photos in a grid of equal cells. The text of the
// section and the captions stay in the page for screen readers and show under the enlarged photo (src/scripts/lightbox.ts);
// a section without photos shows its text on the right instead.
// A stop without a heading of its own fails the build: it is usually a typo.
const text = node => node.type === 'text' ? node.value : (node.children ?? []).map(text).join('');

/** Markdown turns straight quotes, dashes and dots into typographic ones; names are compared without that difference. @param {string} name */
export const plainName = name => name.trim().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/…/g, '...').replace(/-{2,3}|[–—]/g, '-');

/** @param {string | Date} date @param {boolean} english */
export function dayLabel(date, english) {
  const day = new Date(date);
  return english ? day.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) : `${day.getUTCMonth() + 1} 月 ${day.getUTCDate()} 日`;
}

const el = (tagName, className, children) => ({ type: 'element', tagName, properties: { className }, children });
/** Nodes that move into a cell are copied: the originals are removed. */
const copy = node => node.type === 'element' ? { type: 'element', tagName: node.tagName, properties: { ...node.properties }, children: node.children.map(copy) } : { type: node.type, value: node.value };
const has = (node, name) => [node.properties?.className ?? []].flat().includes(name);
/** The figures of a photo or of a pair, see photos.mjs. */
const figures = node => has(node, 'photo') ? [node] : has(node, 'photo-pair') ? node.children.filter(child => has(child, 'photo')) : [];

/** A photo inside other text would be hidden with it. */
const holdsPhoto = node => node.tagName === 'img' || (node.type === 'raw' && /<img\b/i.test(node.value)) || (node.children ?? []).some(holdsPhoto);
const isFootnotes = node => has(node, 'footnotes') || node.properties?.dataFootnotes !== undefined;

/** City and dates for each heading that is a stop. @returns {Map<any, { label: string, day: string }>} */
function stopsOf(headings, stops, english) {
  const out = new Map();
  for (const name of new Set(stops.map(stop => plainName(stop.name)))) {
    // A place visited twice has a heading each time, or one heading with both dates.
    const visits = stops.filter(stop => plainName(stop.name) === name), found = headings.filter(node => plainName(text(node)) === name);
    if (found.length !== 1 && found.length !== visits.length) throw new Error(`Stop "${name}" needs one "## ${name}" heading (or one per visit), found ${found.length}`);
    found.forEach((heading, i) => {
      const here = found.length === 1 ? visits : [visits[i]], days = [...new Set(here.map(stop => dayLabel(stop.date, english)))];
      out.set(heading, { label: [here[0].city, days.join(english ? ', ' : '、')].filter(Boolean).join(' · '), day: new Date(here[0].date).toISOString().slice(0, 10) });
    });
  }
  return out;
}

export const timeline = () => ({ fileURL }) => ({
  name: 'bytedesk-timeline',
  before(root, ctx) {
    const { category, stops } = ctx.data.astro?.frontmatter ?? {};
    if (category !== 'travel') return;
    const nodes = root.children.map(copy), headings = nodes.filter(node => node.type === 'element' && node.tagName === 'h2');
    const places = stopsOf(headings, Array.isArray(stops) ? stops : [], !!fileURL?.pathname.includes('/en/'));
    const notes = nodes.findIndex(isFootnotes), last = notes < 0 ? nodes.length : notes;
    let day;
    headings.forEach((heading, i) => {
      const start = nodes.indexOf(heading) + 1, end = headings[i + 1] ? nodes.indexOf(headings[i + 1]) : last;
      const rest = nodes.slice(start, end), photos = rest.flatMap(figures), words = rest.filter(node => !figures(node).length && (node.type !== 'text' || node.value.trim()));
      if (words.some(holdsPhoto)) throw new Error(`"## ${text(heading)}" has a photo inside other text: put every photo on a line of its own, with an empty line before and after`);
      const place = places.get(heading);
      // The long tick marks the first place of each day.
      const first = i === 0 || (place && place.day !== day);
      day = place?.day ?? day;
      ctx.replaceNode(root.children[start - 1], el('section', ['stop', ...(first ? ['day'] : []), ...(photos.length ? ['with-photos'] : [])], [
        el('div', ['stop-head'], [heading, ...(place ? [el('p', ['stop-meta'], [{ type: 'text', value: place.label }])] : [])]),
        ...(words.length ? [el('div', ['stop-text'], words)] : []),
        ...(photos.length ? [el('div', ['stop-photos'], photos)] : []),
      ]));
      for (const node of root.children.slice(start, end)) ctx.removeNode(node);
    });
  },
});
