// Site search: the index is built per language at /zh/search.json and /en/search.json and loaded on first use.
export type SearchItem = { title: string; href: string; date?: string; description: string; tags?: string[]; body?: string; /** Language of the text when it differs from the page. */ lang?: string };
export type SearchHit = { item: SearchItem; snippet: string };

const fold = (text: string) => text.toLocaleLowerCase();
const SNIPPET = 72;

/** Text around the first match, or the description when it already contains the term. */
export function snippet(item: SearchItem, terms: string[]): string {
 const source = terms.some(term => fold(item.description).includes(term)) || !item.body ? item.description : item.body;
 const at = Math.max(0, ...terms.map(term => fold(source).indexOf(term)));
 if (at <= 20) return source.slice(0, SNIPPET) + (source.length > SNIPPET ? '…' : '');
 return `…${source.slice(at - 12, at - 12 + SNIPPET)}${at - 12 + SNIPPET < source.length ? '…' : ''}`;
}

/** Every term must match. Title matches come first, then tags and summary, then body; ties keep index order (newest first). */
export function search(items: SearchItem[], query: string): SearchHit[] {
 const terms = fold(query.trim()).split(/\s+/).filter(Boolean);
 if (!terms.length) return [];
 return items.map((item, order) => {
  const title = fold(item.title), summary = fold(`${item.description} ${(item.tags ?? []).join(' ')}`), body = fold(item.body ?? '');
  const ranks = terms.map(term => title.includes(term) ? 0 : summary.includes(term) ? 1 : body.includes(term) ? 2 : -1);
  return { item, order, rank: ranks.includes(-1) ? -1 : Math.max(...ranks) };
 }).filter(hit => hit.rank >= 0).sort((a, b) => a.rank - b.rank || a.order - b.order).map(({ item }) => ({ item, snippet: snippet(item, terms) }));
}

/** Markdown source → plain text for the index. */
export function plainText(markdown: string): string {
 return markdown
  .replace(/<[^>]+>/g, ' ')
  .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
  .replace(/^\s*\|?[\s:|-]+\|?\s*$/gm, ' ')
  .replace(/^\s*(?:#{1,6}|>+|[-*+]|\d+\.)\s+/gm, '')
  .replace(/^\s*>\s*$/gm, '')
  .replace(/[*`]/g, '')
  .replace(/[|]|❌|✅|^-{3,}$/gm, ' ')
  .replace(/\s+/g, ' ').trim();
}
