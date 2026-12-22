// Source posts read straight from their frontmatter, so the checks follow real content.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = 'src/content/posts';
export const posts = readdirSync(root, { recursive: true }).map(String).filter(f => f.endsWith('.md')).map(f => {
 const [, fm = '', body = ''] = readFileSync(join(root, f), 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---[^\n]*\n?([\s\S]*)$/) ?? [];
 const field = name => { const m = fm.match(new RegExp(`^${name}:[ \\t]*(?:"([^"\\n]*)"|'([^'\\n]*)'|([^\\n#]*?))[ \\t]*(?:#.*)?\\r?$`, 'm')); return m?.[1] ?? m?.[2] ?? (m?.[3] || undefined); };
 // What a page shows: a trip has the day it began.
 const [start] = field('category') === 'travel' ? (fm.match(/^trip:.*/m) ?? fm.match(/^stops:[\s\S]*/m))[0].match(/\d{4}-\d\d-\d\d/) : [field('date')];
 return { shown: start, key: field('translationKey'), locale: field('locale'), title: field('title'), category: field('category'), date: field('date'), series: field('series'), order: Number(field('seriesOrder')), draft: field('draft') === 'true' || field('sample') === 'true', body };
}).filter(p => !p.draft).sort((a, b) => b.date.localeCompare(a.date));
