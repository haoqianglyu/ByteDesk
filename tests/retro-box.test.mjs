import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { markdownToHtml } from 'satteri';
import { retroBox, retroTitle } from '../src/lib/retroBox.mjs';

const html = md => markdownToHtml(md, { hastPlugins: [retroBox()] }).html;
const retro = '> **这一篇的错和对**\n>\n> - ❌ 我和 *Chitu*：估短了。\n> - ✅ 每步截图排查。\n';

test('the closing 错和对 quote becomes a two-column card', () => {
 const out = html(`正文\n\n${retro}`);
 assert.doesNotMatch(out, /<blockquote/);
 assert.match(out, /<aside class="retro" aria-labelledby="retro" lang="zh-CN">/);
 assert.match(out, /<strong id="retro">这一篇的错和对<\/strong>/);
 assert.match(out, /<div class="retro-col bad">.*走错的.*<p>我和 <em>Chitu<\/em>：估短了。<\/p>/s);
 assert.match(out, /<div class="retro-col good">.*做对的.*<p>每步截图排查。<\/p>/s);
 assert.doesNotMatch(out, /❌|✅/);
});

test('loose lists and several items per side are kept', () => {
 const out = html('> **这一篇的错和对**\n>\n> - ❌ 一\n>\n> - ❌ 二\n>\n> - ✅ 三\n');
 assert.equal(out.match(/<p>/g).length, 3);
 assert.match(out, /<div class="retro-col bad">.*<p>一<\/p>.*<p>二<\/p>.*<\/div>.*<p>三<\/p>/s);
});

test('other quotes and unexpected shapes stay ordinary blockquotes', () => {
 for (const md of ['> 普通引用', '> **别的标题**\n>\n> - ❌ 一\n', '> **这一篇的错和对**\n>\n> - 没有标记\n', `${retro}>\n> 多一段\n`]) {
  const out = html(md);
  assert.match(out, /<blockquote>/, md);
  assert.doesNotMatch(out, /class="retro"/, md);
 }
});

test('every series post that has a retro quote gets the card', () => {
 const dir = new URL('../src/content/posts/zh/', import.meta.url);
 const posts = readdirSync(dir).filter(name => name.startsWith('xiaobu-diary-'));
 let found = 0;
 for (const name of posts) {
  const md = readFileSync(new URL(name, dir), 'utf8').replace(/^---[\s\S]*?---/, '');
  if (!retroTitle(md)) continue;
  assert.match(html(md), /class="retro"/, name); found++;
 }
 assert.ok(found >= 6, 'the xiaobu diary posts end with a retro quote');
});
