import test from 'node:test';
import assert from 'node:assert/strict';
import { markdownToHtml } from 'satteri';
import { photos } from '../src/lib/photos.mjs';

const base = 'https://img.test';
const manifest = { publicBaseUrl: base, objects: [{ key: 'w.jpg', width: 1500, height: 1000 }, { key: 't.jpg', width: 900, height: 1200 }, { key: 'nosize.jpg' }] };
const html = (md, { category = 'daily', ...options } = {}) => markdownToHtml(md, { hastPlugins: [photos({ manifest, placeholders: false, ...options })], data: { astro: { frontmatter: { category } } } }).html;

test('a photo paragraph becomes a figure with its real size and a caption', () => {
 const out = html(`![湖](${base}/w.jpg)`);
 assert.match(out, /<figure class="photo landscape" style="--ratio:1.5"><img [^>]*width="1500" height="1000"[^>]*><figcaption>湖<\/figcaption><\/figure>/);
 assert.match(html(`![湖边的船](${base}/w.jpg "说明")`), /alt="湖边的船"[^>]*><figcaption>说明</);
 const bare = html(`![](${base}/t.jpg)`);
 assert.match(bare, /class="photo portrait"/); assert.match(bare, /alt="照片"/); assert.doesNotMatch(bare, /figcaption/);
});

test('two photos on adjacent lines stand side by side', () => {
 assert.match(html(`![a](${base}/t.jpg)\n![b](${base}/t.jpg)`), /<div class="photo-pair portraits"><figure/);
 assert.match(html(`![a](${base}/w.jpg)\n![b](${base}/t.jpg)`), /<div class="photo-pair"><figure/);
});

test('a point after the address keeps that part of a cropped photo', () => {
 const out = html(`![a](${base}/w.jpg#50,80)`);
 assert.match(out, /src="https:\/\/img\.test\/w\.jpg"/); assert.match(out, /style="object-position:\s?50% 80%;?"/);
 for (const spot of ['50', '50,101', 'top']) assert.throws(() => html(`![a](${base}/w.jpg#${spot})`), /two numbers from 0 to 100/);
 assert.match(html('![a](https://other.test/x.svg#icon)'), /src="https:\/\/other\.test\/x\.svg#icon"/);
});

test('an R2 image without a recorded size fails the build, and placeholders work only when enabled', () => {
 assert.throws(() => html(`![x](${base}/nosize.jpg)`), /r2-manifest-add/);
 assert.throws(() => html(`![x](${base}/missing.jpg)`), /missing\.jpg/);
 assert.match(html('![x](placeholder:1500x1000)', { placeholders: true }), /src="data:image\/svg/);
 assert.doesNotMatch(html('![x](placeholder:1500x1000)'), /data:image/);
});

test('a photo right under a line of text still becomes a figure', () => {
 assert.match(html(`第一行\n![a](${base}/w.jpg)\n![b](${base}/w.jpg)\n最后一行`), /<p>第一行\s*<\/p>\s*<div class="photo-pair">[\s\S]*<\/div>\s*<p>\s*最后一行<\/p>/);
});

test('a linked photo above a photo and one in a heading get their size', () => {
 for (const md of [`[![a](${base}/w.jpg)](https://example.com)\n![b](${base}/w.jpg)`, `## ![h](${base}/w.jpg)`]) {
  const out = html(md);
  assert.equal((out.match(/<img/g) || []).length, (out.match(/width="1500"/g) || []).length, md);
 }
});

test('an image inside a sentence, list or quote stays in place, with its size', () => {
 for (const md of [`文字 ![x](${base}/w.jpg) 文字`, `- ![x](${base}/w.jpg)`, `> ![x](${base}/w.jpg)`]) {
  const out = html(md);
  assert.doesNotMatch(out, /figure/, md); assert.match(out, /width="1500" height="1000"/, md);
 }
 assert.throws(() => html(`- ![x](${base}/missing.jpg)`), /missing\.jpg/);
});
