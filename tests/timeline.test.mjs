// The timeline of a trip in a real browser: two columns, equal cells, and the enlarged photos of one place at a time.
import test, { after, before, describe } from 'node:test';
import assert from 'node:assert/strict';
import { chromePath, launch, serve } from './chrome.mjs';

const skip = !chromePath && !process.env.CI && 'Chrome not found';
// The first place gets twelve photos, upright and lying, drawn here so that nothing depends on the network.
const picture = (w, h) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"/>`)}`;
const twelve = html => html.replace(/(data-prose[^>]*>)/, `$1<figure class="photo"><img src="${picture(900, 600)}" width="900" height="600" alt="开头"></figure>`).replace('落地当天就去打靶。', '$&<a href="/zh/about/">链接</a>').replace(/(<div class="stop-photos">)\s*<figure[\s\S]*?<\/figure>/, (_, open) => open + Array.from({ length: 12 }, (_, i) => { const [w, h] = i % 2 ? [900, 1200] : [1500, 1000]; return `<figure class="photo"><img src="${picture(w, h)}" width="${w}" height="${h}" alt="图 ${i + 1}" loading="lazy"><figcaption>图 ${i + 1}</figcaption></figure>`; }).join(''));

describe('the timeline of a trip', { skip }, () => {
 let site, chrome;
 before(async () => { site = await serve('dist', twelve); chrome = await launch(); });
 after(async () => { await chrome?.close(); site?.close(); });
 const open = options => chrome.open(`${site.url}/zh/posts/korea-2026/`, options);
 const cells = `[...document.querySelectorAll('.stop')].map(stop => { const box = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); }; return { head: box(stop.querySelector('.stop-head')), photos: [...stop.querySelectorAll('img')].map(box) }; })`;

 for (const [name, columns, size] of [['a desktop', 3, { width: 1350, height: 700 }], ['a phone', 2, { width: 390, height: 844, touch: true }]]) test(`names left, equal cells right on ${name}`, async () => {
  const page = await open(size), [first, ...others] = await page.evaluate(cells);
  assert.equal(first.photos.length, 12);
  assert.equal(new Set(first.photos.map(([x]) => x)).size, columns);
  assert.equal(new Set(first.photos.map(([, , w, h]) => `${w}x${h}`)).size, 1, 'upright and lying photos get the same cell');
  for (const { head, photos } of [first, ...others]) {
   assert.ok(head[2] > 120, 'room for the name');
   for (const [x, y, w, h] of photos) { assert.ok(x >= head[0] + head[2] && y >= head[1]); assert.ok(Math.abs(w / h - 4 / 3) < .03); }
  }
  assert.equal(new Set(others.map(({ photos }) => photos[0].slice(2).join())).size, 1, 'places with one photo look alike');
  assert.ok(await page.evaluate('document.documentElement.scrollWidth <= innerWidth'));
  assert.equal(await page.evaluate(`document.querySelector('.stop-text').offsetWidth`), 1, 'the words wait for the enlarged photo');
 });

 test('an enlarged photo shows the words and its caption, and the keys stay within the place', async () => {
  const page = await open({ width: 1350, height: 700 });
  const state = () => page.evaluate(`[document.querySelector('[data-count]').textContent, document.querySelector('[data-caption]').textContent.split('\\n').at(-1), document.querySelector('[data-next]').disabled]`);
  await page.evaluate(`document.querySelectorAll('.stop img')[5].click()`);
  assert.deepEqual(await state(), ['6 / 12', '图 6', false]);
  assert.ok((await page.evaluate(`document.querySelector('[data-caption]').textContent`)).startsWith('落地当天就去打靶。'));
  assert.equal(await page.evaluate(`document.querySelector('[data-caption] a')?.getAttribute('href').endsWith('/zh/about/')`), true, 'a link in the words still works');
  assert.ok(Math.abs(await page.evaluate(`(() => { const r = document.querySelector('[data-stage] img').getBoundingClientRect(); return r.width / r.height; })()`) - .75) < .01, 'whole, not cropped');
  for (let i = 0; i < 9; i++) await page.key('ArrowRight', 'ArrowRight');
  assert.deepEqual(await state(), ['12 / 12', '图 12', true]);
  await page.evaluate(`document.querySelector('[data-close]').click()`);
  await page.until(`!document.querySelector('[data-lightbox]').open`);
  await page.evaluate(`document.querySelectorAll('.stop')[1].querySelector('img').click()`);
  assert.ok(await page.evaluate(`document.querySelector('[data-count]').hidden`), 'the next place has one photo');
  await page.evaluate(`document.querySelector('[data-close]').click()`);
  await page.until(`!document.querySelector('[data-lightbox]').open`);
  await page.evaluate(`document.querySelector('.prose>.photo img').click()`);
  assert.ok(await page.evaluate(`document.querySelector('[data-count]').hidden`), 'a photo before the first place stays by itself');
 });

 test('the focus ring shows after the keyboard opened a photo, not after a click', async () => {
  const page = await open({ width: 1350, height: 700 });
  const focused = `(() => { const e = document.activeElement; return [e.matches('[data-close]'), getComputedStyle(e).outlineStyle]; })()`;
  await page.evaluate(`document.querySelector('.stop img').scrollIntoView({ block: 'center' })`);
  await page.click(...await page.evaluate(`(() => { const r = document.querySelector('.stop img').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`));
  await page.until(`document.querySelector('[data-lightbox]').open`);
  assert.deepEqual(await page.evaluate(focused), [false, 'none']);
  await page.key('Tab', 'Tab');
  assert.deepEqual(await page.evaluate(focused), [true, 'solid']);
  await page.evaluate(`document.querySelector('[data-close]').click()`);
  await page.until(`!document.querySelector('[data-lightbox]').open`);
  await page.key('Enter', 'Enter');
  await page.until(`document.querySelector('[data-lightbox]').open`);
  assert.deepEqual(await page.evaluate(focused), [true, 'solid']);
 });

 test('a swipe turns to the next photo on a phone', async () => {
  const page = await open({ width: 390, height: 844, touch: true });
  await page.evaluate(`document.querySelectorAll('.stop img')[5].click()`);
  await new Promise(resolve => setTimeout(resolve, 300));
  await page.touch(Array.from({ length: 9 }, (_, i) => [[300 - i * 25, 400]]));
  await page.until(`document.querySelector('[data-count]').textContent === '7 / 12'`);
 });
});
