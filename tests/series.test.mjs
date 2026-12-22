import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readMaking } from '../src/lib/making.mjs';
import { makingSchema, seriesDefinitions, seriesById, seriesNavigation, seriesUpcoming, seriesPositionLabel, seriesUrl, seriesSourceLocale } from '../src/lib/series.ts';
import { posts as sources } from './posts.mjs';
import { messages } from '../src/lib/i18n.ts';

const post = (key, order, extra = {}) => ({ translationKey: key, locale: 'zh', title: `T-${key}`, description: `D-${key}`, minutes: 4, date: new Date(`2026-12-0${order}`), series: 'xiaobu', seriesOrder: order, ...extra });
const href = key => `/zh/posts/${key}/`;
const decode = s => s.replaceAll('&#39;', "'").replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
const xiaobu = seriesById('xiaobu');

test('things being made come from their files, latest first, and a mistake names the file', () => {
 assert.deepEqual(seriesDefinitions.map(series => series.id).sort(), readdirSync('src/content/making').filter(name => name.endsWith('.json')).map(name => name.replace('.json', '')).sort());
 assert.equal(xiaobu.name.zh, '小布同学'); assert.equal(xiaobu.title.en, 'Xiaobu Build Diary');
 const all = readMaking(['src/content/making', 'tests/placeholder/making'], makingSchema);
 assert.equal(all.length, seriesDefinitions.length + 3);
 assert.deepEqual(all.map(thing => thing.started), all.map(thing => thing.started).sort().reverse());
 const dir = mkdtempSync(join(tmpdir(), 'making-')), good = readFileSync('src/content/making/xiaobu.json', 'utf8');
 for (const [name, content, message] of [['a.json', '{', /a\.json/], ['a.json', good.replace('2026-12"', '2026-13"'), /a\.json: started/], ['a.json', good.replace(', "en": "Xiaobu" }', ' }'), /a\.json: name\.en/], ['A b.json', good, /file name/]]) {
  writeFileSync(join(dir, name), content);
  assert.throws(() => readMaking([dir], makingSchema), message);
  rmSync(join(dir, name));
 }
 rmSync(dir, { recursive: true });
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
 const ordered = xiaobu.upcoming.find(p => p.order);
 assert.ok(titles([1]).includes(ordered.title.zh));
 assert.ok(!titles([1, ordered.order]).includes(ordered.title.zh));
 assert.equal(titles([]).length, xiaobu.upcoming.length);
});

test('series position text is localized', () => {
 assert.equal(seriesPositionLabel(messages.zh.seriesPosition, 2, 5), '第 2 篇，共 5 篇');
 assert.equal(seriesPositionLabel(messages.en.seriesPosition, 2, 5), 'Part 2 of 5');
});

test('series pages are built in both languages and list every part in order', () => {
 const sitemap = readFileSync('dist/sitemap.xml', 'utf8');
 for (const series of seriesDefinitions) for (const locale of ['zh', 'en']) {
  const url = seriesUrl(locale, series.id);
  const html = readFileSync(join('dist', url, 'index.html'), 'utf8');
  for (const text of [series.title, series.intro, ...Object.values(series.progress ?? {})]) assert.ok(decode(html).includes(text[locale]), text[locale]);
  assert.ok(html.includes(series.cover));
  assert.ok(html.includes(seriesUrl(locale === 'zh' ? 'en' : 'zh', series.id)), 'language switch keeps the series');
  assert.ok(sitemap.includes(url));
  assert.ok(html.includes(`<a class="back" href="/${locale}/making/"`), 'a way back to the list');
  const own = sources.filter(p => p.series === series.id && p.locale === locale);
  const shown = (own.length ? own : sources.filter(p => p.series === series.id && p.locale === 'zh')).sort((a, b) => a.order - b.order);
  assert.deepEqual([...html.matchAll(/<h2><a href="\/\w+\/posts\/([^/]+)\//g)].map(m => m[1]), shown.map(p => p.key));
 }
});

test('the making page lists every thing; while there is one, its diary follows', () => {
 const redirects = readFileSync('public/_redirects', 'utf8');
 for (const locale of ['zh', 'en']) {
  const html = readFileSync(`dist/${locale}/making/index.html`, 'utf8');
  const links = [...html.matchAll(/<h2><a href="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(links.slice(0, seriesDefinitions.length), seriesDefinitions.map(series => seriesUrl(locale, series.id)));
  assert.equal(links.length > seriesDefinitions.length, seriesDefinitions.length === 1);
  assert.ok(html.includes(`<a href="/${locale}/making/" aria-current="page">${messages[locale].making}</a>`), 'in the menu');
  assert.ok(readFileSync(`dist/${locale}/index.html`, 'utf8').includes(`<a href="/${locale}/making/">`));
  for (const old of [`/${locale}/series/xiaobu/`, `/${locale}/series/xiaobu`]) assert.ok(redirects.includes(`${old} /${locale}/making/xiaobu/ 301\n`), old);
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
