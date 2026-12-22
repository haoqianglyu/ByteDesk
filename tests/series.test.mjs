import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { seriesDefinitions, seriesById, seriesNavigation, seriesUpcoming, seriesPositionLabel, seriesUrl, seriesSourceLocale } from '../src/lib/series.ts';
import { categoryIds, messages } from '../src/lib/i18n.ts';

const post = (key, order, extra = {}) => ({ translationKey: key, locale: 'zh', title: `T-${key}`, description: `D-${key}`, minutes: 4, date: new Date(`2026-12-0${order}`), series: 'xiaobu', seriesOrder: order, ...extra });
const href = key => `/zh/posts/${key}/`;
const xiaobu = seriesById('xiaobu');

test('series definitions are complete and bilingual', () => {
 const ids = new Set();
 for (const series of seriesDefinitions) {
  assert.match(series.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.ok(!ids.has(series.id), `duplicate series ${series.id}`); ids.add(series.id);
  assert.ok(categoryIds.includes(series.category));
  for (const locale of ['zh', 'en']) for (const text of [series.title, series.shortTitle, series.intro, series.coverAlt, series.progress.stage, series.progress.goal, ...series.placeholders.map(p => p.title)]) assert.ok(text[locale]?.trim(), `${series.id} needs ${locale} text`);
  assert.ok(series.coverWidth > 0 && series.coverHeight > 0);
 }
 assert.equal(xiaobu.category, 'make');
 assert.equal(xiaobu.title.zh, '小布同学造机日记');
 assert.equal(xiaobu.title.en, 'Xiaobu Build Diary');
});

test('series navigation orders posts by seriesOrder and links previous and next', () => {
 const posts = [post('c', 3), post('a', 1), post('b', 2)];
 const middle = seriesNavigation(posts, posts[2], href);
 assert.equal(middle.series.id, 'xiaobu');
 assert.equal(middle.position, 2);
 assert.equal(middle.total, 3);
 assert.deepEqual(middle.posts.map(item => item.key), ['a', 'b', 'c']);
 assert.deepEqual(middle.posts.map(item => item.current), [false, true, false]);
 assert.equal(middle.previous.href, '/zh/posts/a/');
 assert.equal(middle.next.href, '/zh/posts/c/');
 assert.equal(seriesNavigation(posts, posts[1], href).previous, undefined, 'first post has no previous link');
 assert.equal(seriesNavigation(posts, posts[0], href).next, undefined, 'last post has no next link');
});

test('series navigation only counts published posts in the same language and series', () => {
 const current = post('b', 2);
 const posts = [
  post('a', 1), current, post('c', 3, { draft: true }), post('d', 4, { locale: 'en' }),
  post('e', 5, { series: 'another' }), post('f', 6, { series: undefined, seriesOrder: undefined }), post('g', 7),
 ];
 const nav = seriesNavigation(posts, current, href);
 assert.deepEqual(nav.posts.map(item => item.key), ['a', 'b', 'g']);
 assert.equal(nav.next.key, 'g', 'drafts are skipped when linking forward');
 assert.equal(seriesNavigation(posts, posts[5], href), undefined, 'posts outside a series render no navigation');
 assert.equal(seriesNavigation(posts, posts[4], href), undefined, 'unknown series render no navigation');
 assert.equal(seriesNavigation(posts, posts[2], href), undefined, 'draft posts render no navigation');
 assert.equal(seriesNavigation([current], current, href).total, 1);
});

test('a page without its own posts falls back to the Chinese originals', () => {
 const zhOnly = [post('a', 1)];
 assert.equal(seriesSourceLocale(zhOnly, 'xiaobu', 'en'), 'zh');
 assert.equal(seriesSourceLocale([...zhOnly, post('a', 1, { locale: 'en' })], 'xiaobu', 'en'), 'en');
 assert.equal(seriesSourceLocale([], 'xiaobu', 'en'), 'en');
});

test('planned parts disappear once a post with their order is published', () => {
 const titles = orders => seriesUpcoming(xiaobu, orders).map(p => p.title.zh);
 const ordered = xiaobu.placeholders.find(p => p.order);
 assert.ok(titles([1]).includes(ordered.title.zh));
 assert.ok(!titles([1, ordered.order]).includes(ordered.title.zh));
 assert.equal(titles([]).length, xiaobu.placeholders.length);
});

test('series position text is localized', () => {
 assert.equal(seriesPositionLabel(messages.zh.seriesPosition, 2, 5), '第 2 篇，共 5 篇');
 assert.equal(seriesPositionLabel(messages.en.seriesPosition, 2, 5), 'Part 2 of 5');
});

const sources = readdirSync('src/content/posts', { recursive: true }).map(String).filter(f => f.endsWith('.md')).map(f => {
 const fm = readFileSync(join('src/content/posts', f), 'utf8').match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
 const field = name => fm.match(new RegExp(`^${name}:\\s*"?([^"\\n]*)"?\\s*$`, 'm'))?.[1];
 return { key: field('translationKey'), locale: field('locale'), series: field('series'), order: Number(field('seriesOrder')), draft: field('draft') === 'true' || field('sample') === 'true' };
}).filter(p => !p.draft);

test('series pages are built in both languages and list every part in order', () => {
 const sitemap = readFileSync('dist/sitemap.xml', 'utf8');
 for (const series of seriesDefinitions) for (const locale of ['zh', 'en']) {
  const url = seriesUrl(locale, series.id);
  const html = readFileSync(join('dist', url, 'index.html'), 'utf8');
  for (const text of [series.title, series.intro, series.progress.stage, series.progress.goal]) assert.ok(html.includes(text[locale]));
  assert.ok(html.includes(series.cover));
  assert.ok(html.includes(seriesUrl(locale === 'zh' ? 'en' : 'zh', series.id)), 'language switch keeps the series');
  assert.ok(sitemap.includes(url));
  const own = sources.filter(p => p.series === series.id && p.locale === locale);
  const shown = (own.length ? own : sources.filter(p => p.series === series.id && p.locale === 'zh')).sort((a, b) => a.order - b.order);
  assert.deepEqual([...html.matchAll(/<h2><a href="\/\w+\/posts\/([^/]+)\//g)].map(m => m[1]), shown.map(p => p.key));
 }
});

test('article pages show the scale and the pager exactly for posts in a series', () => {
 for (const post of sources) {
  const html = readFileSync(join('dist', post.locale, 'posts', post.key, 'index.html'), 'utf8');
  const scale = html.match(/<ol class="scale series"[\s\S]*?<\/ol>/)?.[0];
  const pager = html.match(/<nav class="pager"[\s\S]*?<\/nav>/)?.[0];
  if (!post.series) { assert.equal(scale ?? pager, undefined, post.key); continue; }
  const total = sources.filter(p => p.series === post.series && p.locale === post.locale).length;
  if (total === 1) assert.equal(scale, undefined, 'a single part needs no scale');
  else {
   assert.equal((scale.match(/<li/g) || []).length, total, 'one tick per part');
   assert.equal((scale.match(/aria-current="page"/g) || []).length, 1);
  }
  assert.match(pager, post.locale === 'zh' ? /第 \d+ 篇，共 \d+ 篇/ : /Part \d+ of \d+/);
  assert.ok(html.indexOf('class="prose"') < html.indexOf('class="pager"'));
 }
});
