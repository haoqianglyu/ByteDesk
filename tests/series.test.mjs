import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { seriesDefinitions, seriesById, seriesNavigation, seriesOutline, seriesCards, seriesPositionLabel, seriesUrl, seriesPlannedCount, seriesProgress, seriesSourceLocale } from '../src/lib/series.ts';
import { categoryIds, messages } from '../src/lib/i18n.ts';

const post = (key, order, extra = {}) => ({ translationKey: key, locale: 'zh', title: `T-${key}`, description: `D-${key}`, minutes: 4, date: new Date(`2026-12-0${order}`), series: 'xiaobu', seriesOrder: order, seriesChapter: 'origin', ...extra });
const href = key => `/zh/posts/${key}/`;
const xiaobu = seriesById('xiaobu');

test('series definitions are complete and bilingual', () => {
 const ids = new Set();
 for (const series of seriesDefinitions) {
  assert.match(series.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.ok(!ids.has(series.id), `duplicate series ${series.id}`); ids.add(series.id);
  assert.ok(categoryIds.includes(series.category));
  for (const locale of ['zh', 'en']) for (const text of [series.title, series.shortTitle, series.intro, series.coverAlt, series.progress.stage, series.progress.goal, ...series.chapters.map(c => c.title), ...series.placeholders.map(p => p.title)]) assert.ok(text[locale]?.trim(), `${series.id} needs ${locale} text`);
  const chapters = new Set(series.chapters.map(c => c.id));
  assert.equal(chapters.size, series.chapters.length, 'chapter ids are unique');
  for (const item of series.placeholders) assert.ok(chapters.has(item.chapter), `placeholder chapter ${item.chapter}`);
  assert.ok(series.coverWidth > 0 && series.coverHeight > 0);
 }
 assert.equal(xiaobu.category, 'make');
 assert.equal(xiaobu.title.zh, '小布同学造机日记');
 assert.equal(xiaobu.title.en, 'Xiaobu Build Diary');
 assert.deepEqual(xiaobu.chapters.map(c => c.id), ['origin', 'print', 'next']);
});

test('series navigation orders posts by seriesOrder and links previous and next', () => {
 const posts = [post('c', 3, { seriesChapter: 'print' }), post('a', 1), post('b', 2, { seriesChapter: 'print' })];
 const middle = seriesNavigation(posts, posts[2], 'zh', href);
 assert.equal(middle.series.id, 'xiaobu');
 assert.equal(middle.position, 2);
 assert.equal(middle.total, 3);
 assert.equal(middle.planned, seriesPlannedCount(xiaobu), 'the planned length covers the placeholders still to come');
 assert.deepEqual(middle.posts.map(item => item.key), ['a', 'b', 'c']);
 assert.deepEqual(middle.posts.map(item => item.current), [false, true, false]);
 assert.equal(middle.previous.href, '/zh/posts/a/');
 assert.equal(middle.next.href, '/zh/posts/c/');
 assert.equal(seriesNavigation(posts, posts[1], 'zh', href).previous, undefined, 'first post has no previous link');
 assert.equal(seriesNavigation(posts, posts[0], 'zh', href).next, undefined, 'last post has no next link');
});

test('series navigation only counts published posts in the same language and series', () => {
 const current = post('b', 2);
 const posts = [
  post('a', 1), current, post('c', 3, { draft: true }), post('d', 4, { locale: 'en' }),
  post('e', 5, { series: 'another' }), post('f', 6, { series: undefined, seriesOrder: undefined }), post('g', 7),
 ];
 const nav = seriesNavigation(posts, current, 'zh', href);
 assert.deepEqual(nav.posts.map(item => item.key), ['a', 'b', 'g']);
 assert.equal(nav.next.key, 'g', 'drafts are skipped when linking forward');
 assert.equal(seriesNavigation(posts, posts[5], 'zh', href), undefined, 'posts outside a series render no navigation');
 assert.equal(seriesNavigation(posts, posts[4], 'zh', href), undefined, 'unknown series render no navigation');
 assert.equal(seriesNavigation(posts, posts[2], 'zh', href), undefined, 'draft posts render no navigation');
 assert.equal(seriesNavigation([current], current, 'zh', href).total, 1);
});

test('series outline groups posts by chapter, keeps placeholders unlinked and collects unknown chapters', () => {
 const posts = [post('a', 1), post('b', 2, { seriesChapter: 'print' }), post('c', 3, { seriesChapter: undefined })];
 const outline = seriesOutline(xiaobu, posts, 'zh', href, 'b');
 assert.deepEqual(outline.groups.map(g => g.id), ['origin', 'print', 'next', 'other']);
 const postsIn = group => group.entries.filter(e => e.kind === 'post');
 assert.deepEqual(postsIn(outline.groups[0]).map(e => e.key), ['a']);
 assert.equal(postsIn(outline.groups[1])[0].current, true);
 assert.equal(postsIn(outline.groups[1])[0].position, 2);
 assert.equal(postsIn(outline.groups[2]).length, 0);
 // Ordered placeholders sit among the posts by seriesOrder and disappear once that order is published.
 const origin = outline.groups[0].entries;
 assert.equal(origin[0].key, 'a', 'published post 1 comes before planned post 3');
 assert.ok(origin.slice(1).every(e => e.kind === 'placeholder'));
 const planned = xiaobu.placeholders.filter(p => p.chapter === 'origin');
 assert.deepEqual(origin.slice(1).map(e => e.title), planned.filter(p => ![2, 3].includes(p.order)).map(p => p.title.zh), 'orders 2 and 3 are published (posts b, c), so their placeholders are hidden');
 const upcoming = outline.groups[2].entries;
 const nextPlanned = xiaobu.placeholders.filter(p => p.chapter === 'next' && ![2, 3].includes(p.order));
 assert.ok(upcoming.every(e => e.kind === 'placeholder'));
 assert.deepEqual(upcoming.map(e => e.title), nextPlanned.map(p => p.title.zh), 'no next-chapter post is published in this fixture, so every planned title is listed');
 assert.ok(upcoming.every(e => !('href' in e)), 'placeholders are not links');
 assert.deepEqual(outline.groups[3].entries.map(e => e.key), ['c']);
 assert.deepEqual(seriesOutline(xiaobu, posts, 'en', key => `/en/posts/${key}/`).posts, [], 'English outline has no Chinese posts');
});

test('planned length, progress and the fallback language', () => {
 assert.equal(seriesPlannedCount(xiaobu), Math.max(...xiaobu.placeholders.map(p => p.order ?? 0)), 'only numbered slots count');
 assert.equal(seriesPlannedCount(xiaobu, [99]), 99, 'a published order past the plan extends it');
 const { planned, cells } = seriesProgress(xiaobu, [1, 2, 4]);
 assert.equal(planned, Math.max(4, seriesPlannedCount(xiaobu)));
 assert.deepEqual(cells.slice(0, 4), ['on', 'on', undefined, 'now'], 'cells follow the published orders, not the post count');
 const zhOnly = [post('a', 1)];
 assert.equal(seriesSourceLocale(zhOnly, 'xiaobu', 'en'), 'zh');
 assert.equal(seriesSourceLocale([...zhOnly, post('a', 1, { locale: 'en' })], 'xiaobu', 'en'), 'en');
 assert.equal(seriesSourceLocale([], 'xiaobu', 'en'), 'en');
 const [card] = seriesCards('make', zhOnly, 'en', key => key);
 assert.equal(card.count, 1);
 assert.equal(card.inSource, true);
});

test('category cards list each series of the category with its post count', () => {
 const cards = seriesCards('make', [post('a', 1), post('b', 2, { draft: true }), post('c', 3, { locale: 'en' })], 'zh', key => `https://img.test/${key}`);
 assert.equal(cards.length, 1);
 assert.equal(cards[0].count, 1);
 assert.equal(cards[0].href, '/zh/series/xiaobu/');
 assert.equal(cards[0].cover, 'https://img.test/make/2026/xiaobu/series-cover.jpg');
 assert.deepEqual(seriesCards('code', [], 'zh', key => key), []);
});

test('series position text is localized', () => {
 assert.equal(seriesPositionLabel(messages.zh.seriesPosition, 2, 5), '第 2 篇 / 共 5 篇');
 assert.equal(seriesPositionLabel(messages.en.seriesPosition, 2, 5), 'Part 2 of 5');
 assert.equal(seriesPositionLabel(messages.zh.seriesPart, 3), '第 3 篇');
});

test('series pages are built in both languages, listed in the sitemap and linked from their category', () => {
 const sitemap = readFileSync('dist/sitemap.xml', 'utf8');
 const posts = readdirSync('src/content/posts', { recursive: true }).filter(f => String(f).endsWith('.md')).map(f => readFileSync(join('src/content/posts', String(f)), 'utf8'));
 for (const series of seriesDefinitions) {
  for (const locale of ['zh', 'en']) {
   const other = locale === 'zh' ? 'en' : 'zh';
   const url = seriesUrl(locale, series.id);
   const html = readFileSync(join('dist', url, 'index.html'), 'utf8');
   assert.ok(html.includes(`<h1>${series.title[locale]}</h1>`));
   assert.ok(html.includes(series.intro[locale]));
   assert.ok(html.includes(series.progress.stage[locale]) && html.includes(series.progress.goal[locale]));
   assert.ok(html.includes(series.cover), 'series cover is shown');
   assert.ok(html.includes(seriesUrl(other, series.id)), 'language switch keeps the series');
   for (const chapter of series.chapters) assert.ok(html.includes(chapter.title[locale]), `chapter ${chapter.id}`);
   const members = l => posts.filter(text => new RegExp(`^series:\\s*"?${series.id}"?\\s*$`, 'm').test(text) && new RegExp(`^locale:\\s*"?${l}"?`, 'm').test(text) && !/^draft:\s*true/m.test(text));
   const published = members(locale).length;
   // A language without its own posts lists the Chinese originals, placeholders included.
   const source = published || !members('zh').length ? locale : 'zh';
   const publishedOrders = new Set(members(source).map(text => Number(text.match(/^seriesOrder:\s*(\d+)/m)?.[1])));
   for (const item of series.placeholders.filter(p => !(p.order && publishedOrders.has(p.order)))) assert.match(html, new RegExp(`<div class="series-entry upcoming"[^>]*>[\\s\\S]*?${item.title[source].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
   if (source !== locale) assert.ok(html.includes(`/${locale}/posts/`) && html.includes(messages[locale].inChinese), 'fallback lists the originals under this language and says so');
   assert.equal(html.includes('data-series-empty'), published === 0, 'an empty language shows a notice');
   assert.ok(sitemap.includes(url), `sitemap lists ${url}`);
   const category = readFileSync(join('dist', locale, 'category', series.category, 'index.html'), 'utf8');
   assert.match(category, new RegExp(`<a href="${url}" class="series-card"`), 'category page shows the series card');
  }
 }
});

// Every published source post with `series` gets the breadcrumb and the navigation block; every other post does not.
// Until a real series post is published this only asserts the absence on the current posts.
test('built article pages render series navigation exactly for posts in a series', () => {
 const source = resolve('src/content/posts');
 const files = readdirSync(source, { recursive: true }).filter(file => String(file).endsWith('.md'));
 for (const file of files) {
  const text = readFileSync(join(source, String(file)), 'utf8');
  const frontmatter = text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
  const field = name => frontmatter.match(new RegExp(`^${name}:\\s*"?([^"\\n]*)"?\\s*$`, 'm'))?.[1];
  if (field('draft') === 'true') continue;
  const locale = field('locale');
  const page = join('dist', locale, 'posts', field('translationKey'), 'index.html');
  assert.ok(existsSync(page), page);
  const html = readFileSync(page, 'utf8');
  const nav = html.match(/<nav class="series-nav"[\s\S]*?<\/nav>/)?.[0];
  if (!field('series')) { assert.equal(nav, undefined, `${page} is not in a series`); assert.ok(!html.includes('post-pos')); continue; }
  const series = seriesById(field('series'));
  assert.ok(nav, `${page} must render its series navigation`);
  assert.ok(nav.includes(series.title[locale]));
  assert.match(nav, locale === 'zh' ? /第 \d+ 篇 \/ 共 \d+ 篇/ : /Part \d+ of \d+/);
  assert.equal((nav.match(/aria-current="page"/g) || []).length, 1, 'exactly one current post is highlighted');
  assert.match(nav, /<details class="series-list"/);
  const crumbs = html.match(/<nav class="post-crumb[\s\S]*?<\/nav>/)?.[0];
  assert.ok(crumbs?.includes(seriesUrl(locale, series.id)) && crumbs.includes(series.shortTitle[locale]), 'breadcrumb links the series');
  const at = html.indexOf('class="series-nav"');
  assert.ok(html.indexOf('class="prose"') < at && at < html.indexOf('</article>'), 'series navigation sits after the body, inside the article');
 }
});

test('the last published post points at the next ordered placeholder as upcoming', () => {
 const posts = [post('a', 1), post('b', 2)];
 const last = seriesNavigation(posts, posts[1], 'zh', href);
 assert.equal(last.next, undefined);
 const expected = seriesById('xiaobu').placeholders.filter(p => p.order > 2).sort((x, y) => x.order - y.order)[0].title.zh;
 assert.equal(last.upcoming, expected);
 assert.equal(seriesNavigation(posts, posts[0], 'zh', href).upcoming, undefined, 'a published next post wins over placeholders');
});
