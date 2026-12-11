import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { markdownToHtml } from 'satteri';
import { retroBox } from '../src/lib/retroBox.mjs';

const html = md => markdownToHtml(md, { hastPlugins: [retroBox()] }).html;
const retro = '> **这一篇的错和对**\n>\n> - ❌ 我和 *Chitu*：估短了。\n> - ✅ 每步截图排查。\n';

test('the closing 错和对 quote becomes a two-column card', () => {
 const out = html(`正文\n\n${retro}`);
 assert.doesNotMatch(out, /<blockquote/);
 assert.match(out, /<aside class="retro" aria-labelledby="Retro" lang="zh-CN">/);
 assert.match(out, /<h2 id="Retro">这一篇的错和对<\/h2>/);
 assert.match(out, /<div class="retro-col bad">.*走错的.*<p>我和 <em>Chitu<\/em>：估短了。<\/p>/s);
 assert.match(out, /<div class="retro-col good">.*做对的.*<p>每步截图排查。<\/p>/s);
 assert.doesNotMatch(out, /❌|✅/);
});

test('loose lists and several items per side are kept', () => {
 const out = html('> **这一篇的错和对**\n>\n> - ❌ 一\n>\n> - ❌ 二\n>\n> - ✅ 三\n');
 assert.equal(out.match(/<p>/g).length, 3);
 assert.match(out, /<div class="retro-col bad">.*<p>一<\/p>.*<p>二<\/p>.*<\/div>.*<p>三<\/p>/s);
});

test('a nested list stays a block beside its paragraph', () => {
 for (const md of ['> **这一篇的错和对**\n>\n> - ❌ 一\n>   - 细节\n> - ✅ 二\n', '> **这一篇的错和对**\n>\n> - ❌ 一\n>\n>   - 细节\n>\n> - ✅ 二\n']) {
  const out = html(md);
  assert.match(out, /class="retro"/, md);
  assert.doesNotMatch(out, /<p>(?:(?!<\/p>)[^])*<ul>/, md);
  assert.match(out, /<p>一<\/p><ul>.*细节.*<\/ul>/s, md);
 }
});

test('other quotes and unexpected shapes stay ordinary blockquotes without a card heading', () => {
 for (const md of ['> 普通引用', '> **别的标题**\n>\n> - ❌ 一\n', '> **这一篇的错和对**\n>\n> - 没有标记\n', `${retro}>\n> 多一段\n`]) {
  const out = html(md);
  assert.match(out, /<blockquote>/, md);
  assert.doesNotMatch(out, /class="retro"|id="Retro"/, md);
 }
 // An earlier, unrelated bold quote does not stop the real one from being transformed.
 assert.match(html(`> **注意**\n>\n> - 一\n\n正文\n\n${retro}`), /<blockquote>[^]*<aside class="retro"/);
});

test('every series post that has a retro quote gets the card', () => {
 const dir = new URL('../src/content/posts/zh/', import.meta.url);
 let found = 0;
 for (const name of readdirSync(dir).filter(name => name.startsWith('xiaobu-diary-'))) {
  const md = readFileSync(new URL(name, dir), 'utf8').replace(/^---[\s\S]*?---/, '');
  if (!md.includes('**这一篇的错和对**')) continue;
  assert.match(html(md), /class="retro"/, name); found++;
 }
 assert.ok(found >= 6, 'the xiaobu diary posts end with a retro quote');
});

// The built page lists the card in its table of contents once, with an id no slugged heading can take.
test('built pages link the card from the table of contents exactly when it exists', { skip: !existsSync('dist/zh/posts/xiaobu-diary-03/index.html') }, () => {
 const page = readFileSync('dist/zh/posts/xiaobu-diary-03/index.html', 'utf8');
 assert.equal(page.match(/id="Retro"/g)?.length, 1);
 assert.equal(page.match(/<nav><a [^]*?<\/nav>/)?.[0].match(/href="#Retro"/g)?.length, 1);
 assert.doesNotMatch(readFileSync('dist/en/posts/a-desktop-in-vue/index.html', 'utf8'), /#Retro/);
});
