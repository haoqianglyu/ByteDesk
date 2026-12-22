import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { markdownToHtml } from 'satteri';
import { retroBox } from '../src/lib/retroBox.mjs';

const html = md => markdownToHtml(md, { hastPlugins: [retroBox()] }).html;
const retro = '> **这一篇的错和对**\n>\n> - ❌ 我和 *Chitu*：估短了。\n> - ✅ 每步截图排查。\n';

test('the closing 错和对 quote becomes a list with drawn marks, in source order', () => {
 const out = html(`正文\n\n${retro}`);
 assert.doesNotMatch(out, /<blockquote/);
 assert.match(out, /<aside class="retro" aria-labelledby="Retro" lang="zh-CN">/);
 assert.match(out, /<p id="Retro" class="retro-title">这一篇的错和对<\/p>/);
 assert.match(out, /<svg[^>]*aria-label="错"[\s\S]*?<p>我和 <em>Chitu<\/em>：估短了。<\/p>[\s\S]*<svg[^>]*aria-label="对"[\s\S]*?<p>每步截图排查。<\/p>/);
 assert.doesNotMatch(out, /❌|✅/);
});

test('loose lists and several items per side are kept', () => {
 const out = html('> **这一篇的错和对**\n>\n> - ❌ 一\n>\n> - ✅ 二\n>\n> - ❌ 三\n');
 assert.deepEqual([...out.matchAll(/<li>[\s\S]*?aria-label="(.)"[\s\S]*?<p>(.)<\/p>/g)].map(m => m[1] + m[2]), ['错一', '对二', '错三']);
});

test('a nested list stays a block beside its paragraph', () => {
 for (const md of ['> **这一篇的错和对**\n>\n> - ❌ 一\n>   - 细节\n> - ✅ 二\n', '> **这一篇的错和对**\n>\n> - ❌ 一\n>\n>   - 细节\n>\n> - ✅ 二\n']) {
  const out = html(md);
  assert.match(out, /class="retro"/, md);
  assert.doesNotMatch(out, /<p>(?:(?!<\/p>)[^])*<ul>/, md);
  assert.match(out, /<p>一<\/p><ul>.*细节.*<\/ul>/s, md);
 }
});

test('other quotes and unexpected shapes stay ordinary blockquotes ', () => {
 for (const md of ['> 普通引用', '> **别的标题**\n>\n> - ❌ 一\n', '> **这一篇的错和对**\n>\n> - 没有标记\n', `${retro}>\n> 多一段\n`]) {
  const out = html(md);
  assert.match(out, /<blockquote>/, md);
  assert.doesNotMatch(out, /class="retro"|id="Retro"/, md);
 }
 // An earlier, unrelated bold quote does not stop the real one from being transformed.
 assert.match(html(`> **注意**\n>\n> - 一\n\n正文\n\n${retro}`), /<blockquote>[^]*<aside class="retro"/);
});

test('every series post that has a retro quote gets the list', () => {
 const dir = new URL('../src/content/posts/zh/', import.meta.url);
 let found = 0;
 for (const name of readdirSync(dir).filter(name => name.startsWith('xiaobu-diary-'))) {
  const md = readFileSync(new URL(name, dir), 'utf8').replace(/^---[\s\S]*?---/, '');
  if (!md.includes('**这一篇的错和对**')) continue;
  assert.match(html(md), /class="retro"/, name); found++;
 }
 assert.ok(found >= 3, 'the xiaobu diary posts end with a retro quote');
});
