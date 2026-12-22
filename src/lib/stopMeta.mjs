// Sätteri hast plugin for travel posts: under each `##` heading named like one of the post's `stops`, a small line with
// its city and date (「首尔 · 10 月 29 日」). A stop without a heading of its own fails the build: it is usually a typo.
const text = node => node.type === 'text' ? node.value : (node.children ?? []).map(text).join('');

/** Markdown turns straight quotes, dashes and dots into typographic ones; names are compared without that difference. @param {string} name */
export const plainName = name => name.trim().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/…/g, '...').replace(/-{2,3}|[–—]/g, '-');

/** @param {string | Date} date @param {boolean} english */
export function dayLabel(date, english) {
  const day = new Date(date);
  return english ? day.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) : `${day.getUTCMonth() + 1} 月 ${day.getUTCDate()} 日`;
}

export const stopMeta = () => ({ fileURL }) => ({
  name: 'bytedesk-stop-meta',
  before(root, ctx) {
    const stops = ctx.data.astro?.frontmatter?.stops;
    if (!Array.isArray(stops)) return;
    const headings = root.children.filter(node => node.type === 'element' && node.tagName === 'h2');
    const english = !!fileURL?.pathname.includes('/en/');
    for (const name of new Set(stops.map(stop => plainName(stop.name)))) {
      // A place visited twice has a heading each time, or one heading with both dates.
      const visits = stops.filter(stop => plainName(stop.name) === name), found = headings.filter(node => plainName(text(node)) === name);
      if (found.length !== 1 && found.length !== visits.length) throw new Error(`Stop "${name}" needs one "## ${name}" heading (or one per visit), found ${found.length}`);
      found.forEach((heading, i) => {
        const here = found.length === 1 ? visits : [visits[i]];
        const days = [...new Set(here.map(stop => dayLabel(stop.date, english)))].join(english ? ', ' : '、');
        ctx.insertAfter(heading, { type: 'element', tagName: 'p', properties: { className: ['stop-meta'] }, children: [{ type: 'text', value: [here[0].city, days].filter(Boolean).join(' · ') }] });
      });
    }
  },
});
