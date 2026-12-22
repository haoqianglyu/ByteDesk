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

test('each place of a trip gets one wide photo; other posts get none', () => {
 const md = `## 甲\n\n![1](${base}/w.jpg)\n\n![2](${base}/w.jpg)\n\n## 乙\n\n![3](${base}/t.jpg)\n\n![4](${base}/w.jpg)\n`;
 assert.equal((html(md, { category: 'travel' }).match(/landscape wide/g) || []).length, 2);
 assert.doesNotMatch(html(md), /wide/);
});

test('an R2 image without a recorded size fails the build, and placeholders work only when enabled', () => {
 assert.throws(() => html(`![x](${base}/nosize.jpg)`), /r2-manifest-add/);
 assert.throws(() => html(`![x](${base}/missing.jpg)`), /missing\.jpg/);
 assert.match(html('![x](placeholder:1500x1000)', { placeholders: true }), /src="data:image\/svg/);
 assert.doesNotMatch(html('![x](placeholder:1500x1000)'), /data:image/);
});

test('an image inside a sentence stays inline', () => {
 assert.doesNotMatch(html(`文字 ![x](${base}/w.jpg) 文字`), /figure/);
});
