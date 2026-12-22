// Sätteri hast plugin for travel posts: under each `##` heading named like one of the post's `stops`, a small line with
// its city and date (「首尔 · 10 月 29 日」). A stop without a heading of its own fails the build: it is usually a typo.
const text = node => node.type === 'text' ? node.value : (node.children ?? []).map(text).join('');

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
    for (const stop of stops) {
      const found = headings.filter(node => text(node).trim() === stop.name);
      if (found.length !== 1) throw new Error(`Stop "${stop.name}" needs exactly one "## ${stop.name}" heading, found ${found.length}`);
      const parts = [stop.city, dayLabel(stop.date, !!fileURL?.pathname.includes('/en/'))].filter(Boolean);
      ctx.insertAfter(found[0], { type: 'element', tagName: 'p', properties: { className: ['stop-meta'] }, children: [{ type: 'text', value: parts.join(' · ') }] });
    }
  },
});
