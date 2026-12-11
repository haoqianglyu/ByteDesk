import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { isIndexableSite } from '../src/lib/site.ts';
import { categoryIds, messages } from '../src/lib/i18n.ts';

if (existsSync('.env')) process.loadEnvFile('.env');
const site = new URL(process.env.SITE_URL || 'http://localhost:4321');
const indexable = isIndexableSite(site);

const root = resolve('dist');
const read = path => readFileSync(join(root, path), 'utf8');
function walk(dir) { return readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]); }
// HTML copied verbatim from public/ (e.g. /letterfold/) is standalone, not an Astro page.
const fromPublic = p => existsSync(join(resolve('public'), p.slice(root.length)));
const pages = walk(root).filter(p => p.endsWith('.html') && !fromPublic(p));
const decode = s => s.replaceAll('&amp;', '&').replaceAll('&#39;', "'").replaceAll('&quot;', '"');
// Source posts by locale, read from frontmatter, so counts follow real content.
const sourcePosts = locale => readdirSync(resolve('src/content/posts', locale)).filter(f => f.endsWith('.md')).map(f => {
 const fm = readFileSync(resolve('src/content/posts', locale, f), 'utf8').split('---')[1] || '';
 const field = name => fm.match(new RegExp(`^${name}:\\s*"?([^"\\n]+)"?`, 'm'))?.[1]?.trim();
 return { key: field('translationKey'), draft: field('draft') === 'true', sample: field('sample') === 'true' };
}).filter(p => !p.draft);

test('every desktop route supports client navigation and keeps its page content server rendered', () => {
 for (const file of pages.filter(file => file !== join(root, 'index.html'))) {
  const html = readFileSync(file, 'utf8');
  assert.match(html, /name="astro-view-transitions-enabled"/, file);
  assert.match(html, /data-astro-transition-persist="desktop-shell"/, file);
  assert.match(html, /<main\b[^>]*id="main-content"[^>]*>[\s\S]*?<astro-slot>[\s\S]*?<h1\b/, file);
  assert.match(html, /href="\/(?:zh|en)\/rss.xml"[^>]*data-astro-reload/, file);
 }
});

test('the shell is a glass sidebar plus a phone tab bar, with no fake desktop chrome', () => {
 for (const locale of ['zh', 'en']) {
  const t = messages[locale];
  const home = read(`${locale}/index.html`);
  const article = read(`${locale}/posts/a-desktop-in-vue/index.html`);
  for (const html of [home, article]) {
   for (const gone of ['menu-bar', 'traffic-lights', 'window-toolbar', 'window-status', 'class="dock', 'desktop-shortcuts', 'window-resize-handle']) assert.ok(!html.includes(gone), `${locale}: ${gone} removed`);
   assert.match(html, /<aside class="side glass"/);
   assert.equal((html.match(/<nav class="tabbar"[\s\S]*?<\/nav>/)?.[0].match(/<a /g) || []).length, 4, 'four tabs');
   assert.ok(html.includes('class="tab-search glass"') && html.includes('class="m-btn m-more glass"'));
   assert.ok(!html.includes('<canvas'), 'no wallpaper canvas on ordinary pages');
  }
  assert.ok(home.includes(`>${t.home}<`) && decode(home).includes(`>${t.projects}<`));
  assert.match(home, /class="desktop-shell is-home"/);
  assert.match(article, /class="desktop-shell is-reading is-article"/);
  assert.match(read(`${locale}/category/make/index.html`), /<nav class="m-seg"[\s\S]*?aria-current="page"[^>]*>[^<]*<\/a>/);
  assert.ok(!read(`${locale}/about/index.html`).includes('class="m-seg"'));
 }
 assert.equal(messages.zh.home, '首页');
 assert.equal(messages.zh.projects, 'App 与项目');
 assert.equal(messages.en.projects, 'Apps & Projects');
});

test('all internal navigation, scripts, styles and images resolve to build output', () => {
 const failures = [];
 for (const file of pages) {
  const html = readFileSync(file, 'utf8');
  const sourcePath = `/${file.slice(root.length + 1).replace(/index\.html$/, '')}`;
  for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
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

test('both languages have complete home, category, article and RSS pages', () => {
 for (const locale of ['zh', 'en']) {
  const home = read(`${locale}/index.html`);
  assert.match(home, new RegExp(`lang="${locale === 'zh' ? 'zh-CN' : 'en'}"`));
  assert.ok(home.includes(locale === 'zh' ? '记录代码，也记录灵感。' : 'A home for code and ideas.'));
  for (const category of ['pets', 'daily', 'travel', 'code']) {
   const html = read(`${locale}/category/${category}/index.html`);
   assert.match(html, new RegExp(`<article\\b[^>]*>[\\s\\S]*?href="/${locale}/posts/`), `${locale}/${category} must contain a readable story`);
   if(category==='travel'){
    assert.ok(html.includes('data-map-pin'), `${locale}/travel must render its mapped sample location`);
    assert.ok(html.includes(locale==='zh'?'示例地点':'Sample location'));
   }
  }
  const xml = read(`${locale}/rss.xml`);
  assert.equal([...xml.matchAll(/<item>/g)].length, sourcePosts(locale).length);
  assert.ok(xml.includes(`<language>${locale === 'zh' ? 'zh-CN' : 'en'}</language>`));
 }
});

test('every article category, including make, has bilingual pages, navigation and a sitemap entry', () => {
 assert.deepEqual([...categoryIds], ['pets', 'daily', 'travel', 'code', 'make']);
 const sitemap = read('sitemap.xml');
 for (const locale of ['zh', 'en']) {
  const other = locale === 'zh' ? 'en' : 'zh';
  const t = messages[locale];
  for (const category of categoryIds) {
   const html = read(`${locale}/category/${category}/index.html`);
   if (category !== 'travel') assert.ok(html.includes(`<h1>${t[category]}</h1>`), `${locale}/${category} heading`);
   assert.ok(html.includes(t.categoryDescription[category]), `${locale}/${category} description`);
   assert.ok(html.includes(`/${other}/category/${category}/`), `Language switch must preserve ${category}`);
   assert.ok(sitemap.includes(`/${locale}/category/${category}/`), `sitemap must list ${locale}/${category}`);
   assert.ok(read(`${locale}/index.html`).includes(`href="/${locale}/category/${category}/"`), `sidebar must link ${category}`);
  }
 }
 assert.equal(messages.zh.make, '造物');
 assert.equal(messages.en.make, 'Make');
});

test('article body and headings are rendered before client JavaScript runs', () => {
 for (const locale of ['zh', 'en']) {
  const html = read(`${locale}/posts/a-desktop-in-vue/index.html`);
  assert.ok(html.includes(locale === 'zh' ? '从一个小组件开始' : 'Start with one small component'));
  assert.match(html, /<pre[^>]*class="astro-code/);
  assert.match(html, /<code>/);
  assert.ok(html.includes('class="post-toc"'));
  assert.ok(html.includes(`/${locale === 'zh' ? 'en' : 'zh'}/posts/a-desktop-in-vue/`));
  assert.ok(html.includes('noindex, follow'), 'Sample articles should not be indexed');
 }
});

test('photos use the configured R2 origin, have descriptions and dimensions, and are not bundled', () => {
 const manifest = JSON.parse(readFileSync('R2_IMAGES.json', 'utf8'));
 const base = process.env.PUBLIC_IMAGE_BASE_URL || manifest.publicBaseUrl;
 let count = 0;
 for (const page of pages) {
  const html = readFileSync(page, 'utf8');
  for (const match of html.matchAll(/<img\b[^>]*>/g)) {
   // App icons and series-carousel thumbnails sit next to their title inside the same link, so they are decorative there.
   if (!/class="(app-icon|sc-thumb)"/.test(match[0]) || !/alt=""/.test(match[0])) assert.match(match[0], /alt="[^"]+"/);
   assert.match(match[0], /width="\d+"/);
   assert.match(match[0], /height="\d+"/);
   const src = decode(match[0].match(/\bsrc="([^"]+)"/)[1]);
   // The Letterfold poster belongs to the static /letterfold/ product page in public/, not to the photo library.
   if (src.startsWith('/letterfold/')) { assert.ok(existsSync(join('public', src))); continue; }
   assert.equal(new URL(src).origin, new URL(base).origin, 'Photos must use the configured R2 origin');
   count++;
  }
 }
 assert.ok(count > 0, 'Photo references must exist in the generated pages');
 assert.ok(!existsSync('public/images'), 'Do not retain local photo copies');
 assert.ok(!existsSync(join(root, 'images')), 'Do not bundle photos in the site output');
});

test('preview and production builds agree on robots, canonical URLs and sample indexing', () => {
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
 for (const locale of ['zh', 'en']) for (const post of sourcePosts(locale)) {
  const listed = sitemap.includes(`/${locale}/posts/${post.key}/`);
  assert.equal(listed, !post.sample, `${locale}/${post.key}: sample posts stay out of the sitemap, real posts are listed`);
 }
 assert.ok(read('404.html').includes('404'));
});

test('creative spaces have bilingual routes, working detail pages and matching language switches', () => {
 for (const locale of ['zh', 'en']) {
  const other = locale === 'zh' ? 'en' : 'zh';
  for (const route of ['lab', 'lab/glass-playground', 'lab/logo-study', 'lab/pdf-reports', 'projects', 'projects/bytedesk']) {
   const html = read(`${locale}/${route}/index.html`);
   assert.ok(html.includes(`/${other}/${route}/`), `Language switch must preserve ${route}`);
   assert.ok(read('sitemap.xml').includes(`/${locale}/${route}/`));
  }
  const lab = read(`${locale}/lab/glass-playground/index.html`);
  assert.match(lab, /type="range"/);
  assert.match(lab, /id="glass-opacity"/);
  assert.ok(lab.includes(`/${locale}/projects/bytedesk/`));
  const project = read(`${locale}/projects/bytedesk/index.html`);
  assert.ok(project.includes(locale === 'zh' ? '开发中 · 预览版' : 'In development · Preview'));
  assert.ok(read(`${locale}/index.html`).includes(`/${locale}/lab/`));
 }
});

test('Zoji and Letterfold use the matching storefront; Zoji has six localized R2 screenshots', () => {
 const filenames = ['01-home.png', '02-records.png', '03-reminders.png', '04-family.png', '05-hospitals.png', '06-health-record.png'];
 for (const [locale, region] of [['zh', 'cn'], ['en', 'us']]) {
  const otherLocale = locale === 'zh' ? 'en' : 'zh';
  for (const route of ['about', 'projects', 'projects/zoji']) {
   const html = read(`${locale}/${route}/index.html`);
   const stores = [...html.matchAll(/href="(https:\/\/apps\.apple\.com\/[^\"]+)"/g)].map(m => decode(m[1]));
   assert.ok(stores.some(store => store.endsWith('/id6802273364')), `Missing Zoji store link on ${locale}/${route}`);
   if (route !== 'projects/zoji') assert.ok(stores.includes(`https://apps.apple.com/${region}/app/id6823873482`), `Missing Letterfold store link on ${locale}/${route}`);
   for (const store of stores) {
    assert.equal(new URL(store).pathname.split('/')[1], region);
    assert.match(new URL(store).pathname, /\/id(6802273364|6823873482)$/);
   }
  }
  const apps = read(`${locale}/projects/index.html`);
  assert.ok(apps.includes(`/letterfold/preview-${locale}.jpg`) && apps.includes(`href="/letterfold/?lang=${locale}" data-astro-reload`), 'Letterfold card shows its localized poster and links to its page');
  const detail = read(`${locale}/projects/zoji/index.html`);
  for (const file of filenames) assert.ok(detail.includes(`/projects/zoji/${locale}-${file}`));
  assert.ok(!detail.includes(`/projects/zoji/${otherLocale}-`), 'Do not mix localized artwork');
  assert.ok(detail.includes(`/${otherLocale}/projects/zoji/`));
  assert.ok(read('sitemap.xml').includes(`/${locale}/projects/zoji/`));
 }
});


test('3D study has a static fallback and loads only on its own visible island', () => {
 for (const locale of ['zh', 'en']) {
  const detail = read(`${locale}/lab/logo-study/index.html`);
  assert.match(detail, /class="logo-static"/);
  assert.match(detail, /client="visible"/);
  assert.ok(detail.includes(locale === 'zh' ? '在两片之间' : 'Between the pieces'));
  assert.ok(read(`${locale}/lab/index.html`).includes(`/${locale}/lab/logo-study/`));
  for (const route of ['', 'lab/']) {
   const html = read(`${locale}/${route}index.html`);
   assert.ok(!/component-url="[^"]*LogoStudy/.test(html), 'Listing pages must not hydrate the 3D scene');
  }
 }
});


test('Zoji phone is localized, has a static screen, and is isolated to the project detail', () => {
 for (const locale of ['zh', 'en']) {
  const detail = read(`${locale}/projects/zoji/index.html`);
  assert.match(detail, /class="phone-static-screen"/);
  assert.match(detail, /client="visible"/);
  assert.ok(detail.includes(locale === 'zh' ? '选择 App 界面' : 'Choose an app screen'));
  assert.equal((detail.match(/class="phone-dot"/g) || []).length, 6);
  for (const route of ['index.html', 'projects/index.html', 'about/index.html']) {
   assert.ok(!read(`${locale}/${route}`).includes('phone-renderer'), 'Do not initialize the phone outside its detail page');
  }
 }
});
