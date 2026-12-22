import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { isIndexableSite } from '../src/lib/site.ts';
import { plainText } from '../src/lib/search.ts';
import { posts } from './posts.mjs';
import { categoryIds, messages } from '../src/lib/i18n.ts';

if (existsSync('.env')) process.loadEnvFile('.env');
const site = new URL(process.env.SITE_URL || 'http://localhost:4321');
const indexable = isIndexableSite(site);
const locales = ['zh', 'en'];
const root = resolve('dist');
const read = path => readFileSync(join(root, path), 'utf8');
function walk(dir) { return readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]); }
// HTML copied verbatim from public/ (e.g. /letterfold/) is standalone, not an Astro page.
const fromPublic = p => existsSync(join(resolve('public'), p.slice(root.length)));
const pages = walk(root).filter(p => p.endsWith('.html') && !fromPublic(p));
const decode = s => s.replaceAll('&amp;', '&').replaceAll('&#39;', "'").replaceAll('&quot;', '"');
// Tags only: code samples and other text in a post may contain anything.
const markup = html => (html.match(/<[a-z][^>]*>/gi) ?? []).join('\n');
const inLocale = locale => posts.filter(p => p.locale === locale);

test('trips never spell out a route with arrows', () => {
 const pages = [...posts.filter(post => post.category === 'travel').map(post => `${post.locale}/posts/${post.key}/index.html`), ...locales.map(locale => `${locale}/category/travel/index.html`)];
 for (const file of pages) assert.ok(!read(file).includes('→'), file);
});

test('every page has the plain text header, one main landmark and one h1', () => {
 for (const file of pages.filter(file => file !== join(root, 'index.html'))) {
  const html = readFileSync(file, 'utf8');
  assert.equal((html.match(/<h1\b/g) || []).length, 1, `${file}: one h1`);
  assert.equal((html.match(/<main\b/g) || []).length, 1, file);
  const nav = html.match(/<nav class="nav"[\s\S]*?<\/nav>/)?.[0];
  assert.equal((nav?.match(/<a /g) || []).length, 5, `${file}: five entries`);
  assert.ok(html.includes('data-search-open') && html.includes('data-theme-toggle') && html.includes('hreflang='), file);
 }
});

test('the old shell is gone and ordinary pages load no Vue and no three.js', () => {
 for (const file of pages) {
  const html = readFileSync(file, 'utf8');
  assert.doesNotMatch(html, /<[^>]*(?:class|name)="[^"]*(?:desktop-shell|tabbar|wallpaper|astro-view-transitions)/, file);
  assert.ok(!/modulepreload[^>]*(?:three|Scene)/.test(html), file);
 }
 for (const locale of locales) for (const route of ['index.html', 'about/index.html', 'projects/index.html', 'category/travel/index.html', 'making/index.html', 'making/xiaobu/index.html']) {
  assert.ok(!read(`${locale}/${route}`).includes('<astro-island'), `${locale}/${route} is plain HTML`);
 }
});

test('all internal navigation, scripts, styles and images resolve to build output', () => {
 const failures = [];
 for (const file of pages) {
  const html = readFileSync(file, 'utf8');
  const sourcePath = `/${file.slice(root.length + 1).replace(/index\.html$/, '')}`;
  for (const match of markup(html).matchAll(/\b(?:href|src)="([^"]+)"/g)) {
   const raw = decode(match[1]);
   if (!raw.startsWith('/') && !raw.startsWith('#')) continue;
   const url = new URL(raw, `https://bytedesk.test${sourcePath}`);
   const pathname = decodeURIComponent(url.pathname);
   let dest = join(root, pathname);
   if (pathname.endsWith('/')) dest = join(dest, 'index.html');
   if (!existsSync(dest)) { failures.push(`${sourcePath} -> ${raw}`); continue; }
   if (url.hash && dest.endsWith('.html')) {
    const id = decodeURIComponent(url.hash.slice(1));
    if (!readFileSync(dest, 'utf8').includes(`id="${id}"`)) failures.push(`Missing anchor: ${sourcePath} -> ${raw}`);
   }
  }
 }
 assert.deepEqual(failures, []);
});

test('the home page lists every post, newest first, one tick each', () => {
 for (const locale of locales) {
  const html = read(`${locale}/index.html`);
  assert.match(html, new RegExp(`<html lang="${locale === 'zh' ? 'zh-CN' : 'en'}"`));
  // A post without a translation is listed in its own language, so both home pages cover all posts.
  const keys = [...new Set(posts.map(p => p.key))];
  const listed = [...html.matchAll(new RegExp(`<h2><a href="/${locale}/posts/([^/]+)/"`, 'g'))].map(m => m[1]);
  assert.deepEqual([...listed].sort(), [...keys].sort());
  const dates = [...html.matchAll(/<time class="when[^"]*" datetime="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(dates, [...dates].sort().reverse());
  assert.equal(dates.length, keys.length);
 }
});

test('a trip shows its first month in lists and the days it took on its page; the day it was written is only in RSS', () => {
 for (const locale of locales) {
  for (const file of ['index.html', 'category/travel/index.html', 'posts/korea-2026/index.html', 'search.json']) {
   const text = read(`${locale}/${file}`), row = file === 'index.html' ? text.match(/<li[^>]*>(?:(?!<\/li>)[\s\S])*korea-2026[\s\S]*?<\/li>/)[0] : text;
   assert.ok(!row.includes('2026-12-22'), `${locale}/${file}`);
   if (file.startsWith('posts/')) { assert.match(row.replace(/<[^>]+>/g, ''), /2026-10-29 – 11-02/, `${locale}/${file}`); continue; }
   const shown = file === 'search.json' ? JSON.parse(text).find(item => item.href.includes('korea-2026')).date
    : text.match(/<time class="when year-month"[^>]*>([\s\S]*?)<\/time>(?=(?:(?!<\/li>)[\s\S])*korea-2026)/)[1].replace(/<[^>]+>/g, '');
   assert.equal(shown, '2026-10', `${locale}/${file}`);
  }
  assert.doesNotMatch(read(`${locale}/posts/korea-2026/index.html`).match(/<p class="meta"[\s\S]*?<\/p>/)[0], /分钟|min\b/);
 }
 assert.match(read('zh/rss.xml'), /korea-2026[\s\S]*?<pubDate>Tue, 22 Dec 2026/);
});

test('RSS lists the posts of each language', () => {
 for (const locale of locales) {
  const xml = read(`${locale}/rss.xml`);
  assert.equal([...xml.matchAll(/<item>/g)].length, inLocale(locale).length);
  assert.ok(xml.includes(`<language>${locale === 'zh' ? 'zh-CN' : 'en'}</language>`));
 }
});

test('every category keeps its bilingual address; one without posts says so', () => {
 const sitemap = read('sitemap.xml');
 for (const locale of locales) {
  const other = locale === 'zh' ? 'en' : 'zh';
  for (const category of categoryIds) {
   const html = read(`${locale}/category/${category}/index.html`);
   assert.ok(html.includes(`href="/${other}/category/${category}/"`), `language switch keeps ${category}`);
   assert.ok(sitemap.includes(`/${locale}/category/${category}/`));
   const empty = !posts.some(p => p.category === category);
   assert.equal(html.includes('class="empty"'), empty, `${locale}/${category}`);
   if (empty) assert.ok(html.includes(category === 'travel' ? messages[locale].noTravel : messages[locale].noPosts));
  }
 }
 assert.equal(messages.zh.noTravel, '还没有写游记。');
});

test('article text, headings, date and contents are in the HTML before any script runs', () => {
 for (const post of posts) {
  const html = read(`${post.locale}/posts/${post.key}/index.html`);
  assert.ok(html.includes(`<time datetime="${post.shown}"`), post.key);
  const prose = html.slice(html.indexOf('data-prose'), html.indexOf('class="article-comments"'));
  if (post.body.trim()) assert.match(prose.slice(prose.indexOf('>') + 1), /^\s*<(?!\/div)/, `${post.key}: the text was rendered`);
  assert.equal(html.includes('<aside class="toc">'), post.category !== 'travel' && (prose.match(/<h2\b/g) || []).length > 1, `${post.key}: contents from two sections on, except on the timeline of a trip`);
  assert.ok(html.includes('class="article-comments"'), 'comments');
  // The comment thread is bound to this key; see ArticleComments.vue.
  assert.ok(decode(html).includes(`"translationKey":[0,"${post.key}"]`));
 }
});

test('images have a description, keep their size and come from R2 or public/', () => {
 const manifest = JSON.parse(readFileSync('R2_IMAGES.json', 'utf8'));
 const base = process.env.PUBLIC_IMAGE_BASE_URL || manifest.publicBaseUrl;
 let count = 0;
 for (const page of pages) {
  for (const [img] of readFileSync(page, 'utf8').matchAll(/<img\b[^>]*>/g)) {
   assert.match(img, /\balt="/);
   const src = decode(img.match(/\bsrc="([^"]+)"/)[1]);
   if (src.startsWith('/')) continue;
   assert.match(img, /width="\d+"/); assert.match(img, /height="\d+"/);
   assert.equal(new URL(src).origin, new URL(base).origin, src);
   count++;
  }
 }
 assert.ok(count > 0);
 assert.ok(!existsSync('public/images'), 'photos live in R2, not in the repository');
});

test('preview and production builds agree on robots, canonical URLs and the sitemap', () => {
 const home = read('zh/index.html');
 if (indexable) {
  assert.match(read('robots.txt'), /Allow: \//);
  assert.ok(read('robots.txt').includes(new URL('/sitemap.xml', site).href));
  assert.ok(home.includes(`rel="canonical" href="${new URL('/zh/', site).href}"`));
  assert.ok(!home.includes('name="robots" content="noindex'));
 } else {
  assert.match(read('robots.txt'), /Disallow: \//);
  assert.ok(home.includes('name="robots" content="noindex'));
  assert.ok(!home.includes('rel="canonical"'));
 }
 const sitemap = read('sitemap.xml');
 for (const post of posts) assert.ok(sitemap.includes(`/${post.locale}/posts/${post.key}/`), post.key);
 assert.ok(read('404.html').includes('404'));
 assert.ok(!read('404.html').includes('data-locale='), 'a wrong address must not change the saved language');
 assert.ok(read('en/index.html').includes('data-locale="en"'));
});

test('placeholder and sample content never reaches the deployed build', () => {
 const fixtures = readdirSync('tests/placeholder', { recursive: true }).map(String).filter(f => f.endsWith('.md')).map(f => f.replace(/^.*[\\/]|\.md$/g, ''));
 assert.ok(fixtures.length > 0);
 for (const file of walk(root).filter(f => /\.(html|xml|json)$/.test(f) && !fromPublic(f))) {
  const text = readFileSync(file, 'utf8');
  for (const key of fixtures) assert.ok(!text.includes(`/posts/${key}/`), `${file}: ${key}`);
  assert.doesNotMatch(markup(text), /\bsrc="(?:placeholder:|data:image)/, file);
 }
 const expected = [...new Set(posts.map(p => p.key))].sort();
 for (const locale of locales) assert.deepEqual(readdirSync(join(root, locale, 'posts')).sort(), expected);
});

test('redirects: retired posts lead somewhere that exists, in both spellings', () => {
 const rules = read('_redirects').trim().split('\n').map(line => line.trim()).filter(line => line && !line.startsWith('#')).map(line => line.split(/\s+/));
 const from = new Set();
 for (const [source, target, status] of rules) {
  assert.equal(status, '301', source);
  assert.ok(!from.has(source), `duplicate ${source}`); from.add(source);
  assert.ok(!existsSync(join(root, source, 'index.html')), `${source} is still a page`);
  assert.ok(existsSync(join(root, target, 'index.html')), `${source} -> ${target}`);
 }
 for (const [source] of rules) assert.ok(from.has(source.endsWith('/') ? source.slice(0, -1) : `${source}/`), source);
 for (const locale of locales) for (const key of ['a-coffee-pause', 'a-desktop-in-vue', 'a-little-further', 'collecting-small-moments', 'small-code-habits', 'sunshine-duty']) {
  assert.ok(rules.some(([source, target]) => source === `/${locale}/posts/${key}/` && target === `/${locale}/`), key);
 }
});

test('projects, lab and tools keep their bilingual addresses', () => {
 const sitemap = read('sitemap.xml');
 for (const locale of locales) {
  const other = locale === 'zh' ? 'en' : 'zh';
  for (const route of ['lab', 'lab/glass-playground', 'lab/logo-study', 'lab/pdf-reports', 'projects', 'projects/bytedesk', 'projects/zoji', 'about']) {
   assert.ok(read(`${locale}/${route}/index.html`).includes(`/${other}/${route}/`), route);
   assert.ok(sitemap.includes(`/${locale}/${route}/`), route);
  }
  assert.match(read(`${locale}/lab/glass-playground/index.html`), /id="glass-opacity"/);
  assert.match(read(`${locale}/lab/logo-study/index.html`), /class="logo-static"[\s\S]*client="visible"|client="visible"[\s\S]*class="logo-static"/);
  const projects = read(`${locale}/projects/index.html`);
  for (const url of ['https://github.com/clawchitu/xiaobu-robot', 'https://github.com/clawchitu/print-assembly-check', 'https://assembly.haoqianglyu.com/', `/${locale}/making/xiaobu/`]) assert.ok(projects.includes(`href="${url}"`), url);
  const about = read(`${locale}/about/index.html`);
  assert.ok(about.includes('https://shuaiyuan.me/'));
  assert.doesNotMatch(about, /第一版预览|first preview/);
 }
});

test('Zoji and Letterfold use the matching storefront; Zoji has six localized screenshots', () => {
 for (const [locale, region, other] of [['zh', 'cn', 'en'], ['en', 'us', 'zh']]) {
  const projects = read(`${locale}/projects/index.html`), detail = read(`${locale}/projects/zoji/index.html`);
  for (const id of ['id6802273364', 'id6823873482']) assert.ok(projects.includes(id));
  for (const html of [projects, detail]) for (const [, url] of html.matchAll(/href="(https:\/\/apps\.apple\.com\/[^"]+)"/g)) assert.equal(new URL(decode(url)).pathname.split('/')[1], region);
  assert.ok(projects.includes(`href="/letterfold/?lang=${locale}"`));
  assert.equal(new Set([...detail.matchAll(new RegExp(`/projects/zoji/${locale}-0\\d-[^"]+`, 'g'))].map(m => m[0])).size, 6);
  assert.ok(!detail.includes(`/projects/zoji/${other}-`), 'do not mix localized artwork');
 }
});

test('the search index covers posts and projects and carries the body text', () => {
 for (const locale of locales) {
  const items = JSON.parse(read(`${locale}/search.json`));
  for (const post of posts.filter(p => p.locale === locale)) assert.equal(items.find(i => i.href === `/${locale}/posts/${post.key}/`)?.body, plainText(post.body), post.key);
  for (const item of items) assert.ok(existsSync(join(root, new URL(item.href, 'https://x.test').pathname, 'index.html')), item.href);
 }
});
