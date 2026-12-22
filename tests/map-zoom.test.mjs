// The zoomed map in a real browser, on the built site. CI has Chrome; elsewhere set CHROME_PATH if it is not found.
import test, { after, before, describe } from 'node:test';
import assert from 'node:assert/strict';
import { chromePath, launch, serve } from './chrome.mjs';

const skip = !chromePath && !process.env.CI && 'Chrome not found';
const names = `[...document.querySelectorAll('.trip-map a')].filter(a => a.offsetParent).map(a => a.textContent)`;
const middle = selector => `(() => { const r = document.querySelector('${selector}').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`;
const dot = `[...document.querySelectorAll('.trip-map a')].find(a => a.offsetParent && a.dataset.trips.split(' ').includes('korea-2026'))`;
const zoom = `(() => { const box = document.querySelector('.trip-map svg').getAttribute('viewBox').split(' '); return 1000 / box[2]; })()`;

describe('the map zooms', { skip }, () => {
 let site, chrome, page;
 before(async () => { site = await serve('dist'); chrome = await launch(); });
 after(async () => { await chrome?.close(); site?.close(); });
 const open = async (options, path = '/zh/category/travel/') => { page = await chrome.open(site.url + path, options); if (options.script !== false) await page.until(`!document.querySelector('[data-zoom]').hidden`); return page; };
 const desktop = { width: 1350, height: 700 }, phone = { width: 390, height: 500, touch: true };
 const has = (list, name) => list.some(item => item.includes(name));

 test('Seoul and Busan come apart with a click on +, and join again on reset', async () => {
  await open(desktop);
  assert.ok((await page.evaluate(names)).some(name => name.includes('首尔') && name.includes('釜山')));
  assert.ok(await page.evaluate(`document.querySelector('[data-zoom-reset]').hidden`));
  await page.click(...await page.evaluate(middle('[data-zoom-in]')));
  await page.click(...await page.evaluate(middle('[data-zoom-in]')));
  const apart = await page.evaluate(names);
  assert.ok(!apart.some(name => name.includes('首尔') && name.includes('釜山')) && has(apart, '首尔') && has(apart, '釜山'), String(apart));
  // Each where it is: Busan to the south-east, both inside the frame.
  const [seoul, busan] = await page.evaluate(`['首尔', '釜山'].map(name => { const r = [...document.querySelectorAll('.live a')].find(a => a.textContent.includes(name)).getBoundingClientRect(), f = document.querySelector('[data-frame]').getBoundingClientRect(); return [(r.left + r.right) / 2 - f.left, (r.top + r.bottom) / 2 - f.top, f.width, f.height]; })`);
  assert.ok(busan[0] > seoul[0] && busan[1] > seoul[1]);
  for (const [x, y, w, h] of [seoul, busan]) assert.ok(x > 0 && x < w && y > 0 && y < h);
  await page.until(`document.querySelector('.trip-map path').getAttribute('d').length > 100000`);
  await page.click(...await page.evaluate(middle('[data-zoom-reset]')));
  assert.equal(await page.evaluate(zoom), 1);
  assert.ok((await page.evaluate(names)).some(name => name.includes('首尔') && name.includes('釜山')));
  assert.ok(await page.evaluate(`document.querySelector('[data-zoom-reset]').hidden && document.querySelector('.trip-map path').getAttribute('d').length < 40000`));
 });

 test('a double click on a dot zooms in and opens nothing; a single one opens the post', async () => {
  await open(desktop);
  const address = await page.evaluate('location.href');
  await page.click(...await page.evaluate(`(() => { const r = (${dot}).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`), 2);
  await new Promise(resolve => setTimeout(resolve, 500));
  assert.equal(await page.evaluate('location.href'), address);
  assert.ok(await page.evaluate(zoom) > 2);
  // Dragging moves the map and opens nothing either.
  const [x, y] = await page.evaluate(`(() => { const r = (${dot}).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  const from = await page.evaluate(`document.querySelector('.trip-map svg').getAttribute('viewBox')`);
  await page.mouse('mousePressed', x, y, { button: 'left', buttons: 1, clickCount: 1 });
  await page.mouse('mouseMoved', x + 30, y + 10, { buttons: 1 }); await page.mouse('mouseMoved', x + 60, y + 20, { buttons: 1 });
  await page.mouse('mouseReleased', x + 60, y + 20, { button: 'left', clickCount: 1 });
  await new Promise(resolve => setTimeout(resolve, 500));
  assert.notEqual(await page.evaluate(`document.querySelector('.trip-map svg').getAttribute('viewBox')`), from);
  assert.equal(await page.evaluate('location.href'), address);
  await page.click(...await page.evaluate(`(() => { const r = (${dot}).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`));
  await page.until(`location.href !== '${address}'`);
 });

 test('the wheel scrolls the page; with Ctrl or a trackpad pinch it zooms the map', async () => {
  await open({ width: 1350, height: 400 });
  const at = await page.evaluate(middle('[data-frame]'));
  await page.mouse('mouseWheel', ...at, { deltaX: 0, deltaY: 120 });
  await page.until('scrollY > 0');
  assert.equal(await page.evaluate(zoom), 1);
  const before = await page.evaluate('scrollY');
  await page.mouse('mouseWheel', ...await page.evaluate(middle('[data-frame]')), { deltaX: 0, deltaY: -60, modifiers: 2 });
  await page.until(`${zoom} > 1.1`);
  assert.equal(await page.evaluate('scrollY'), before);
 });

 test('one finger scrolls the page over the whole map; two zoom it', async () => {
  await open(phone);
  const [x, y] = await page.evaluate(middle('[data-frame]'));
  const swipe = (dx, dy, steps = 8) => Array.from({ length: steps + 1 }, (_, i) => [[x + dx * i / steps, y + dy * i / steps]]);
  await page.touch(swipe(0, -120));
  await page.until('scrollY > 40');
  assert.equal(await page.evaluate(zoom), 1);
  await new Promise(resolve => setTimeout(resolve, 400)); // The page glides on for a moment.
  await page.evaluate('scrollTo(0, 0)');
  await page.until('scrollY === 0');
  await page.touch(Array.from({ length: 9 }, (_, i) => [[x - 20 - i * 10, y], [x + 20 + i * 10, y]]));
  await page.until(`${zoom} > 3`);
  assert.equal(await page.evaluate('scrollY'), 0);
  // Zoomed in, one finger moves the map …
  const box = () => page.evaluate(`document.querySelector('.trip-map svg').getAttribute('viewBox').split(' ').map(Number)`);
  const from = await box();
  await page.touch(swipe(0, -30));
  assert.ok((await box())[1] > from[1]);
  assert.equal(await page.evaluate('scrollY'), 0);
  // … until its edge, where the page takes over.
  for (let i = 0; i < 12 && await page.evaluate('scrollY') === 0; i++) await page.touch(swipe(0, -120));
  assert.ok(await page.evaluate('scrollY') > 0, 'nobody gets stuck in the map');
 });

 test('phones get Seoul and Busan apart at the closest zoom, each with room for a finger', async () => {
  await open(phone);
  for (let i = 0; i < 4; i++) await page.evaluate(`document.querySelector('[data-zoom-in]').click()`);
  const list = await page.evaluate(names);
  assert.ok(!list.some(name => name.includes('首尔') && name.includes('釜山')), String(list));
  assert.ok(await page.evaluate(`[...document.querySelectorAll('.live a')].every(a => a.offsetWidth >= 24)`));
  assert.ok(await page.evaluate('document.documentElement.scrollWidth <= innerWidth'));
 });

 test('the keyboard zooms, moves and resets, and the focus stays on the map', async () => {
  await open(desktop);
  await page.evaluate(`(${dot}).focus()`);
  await page.key('+', 'Equal');
  assert.ok(await page.evaluate(zoom) > 2);
  const from = await page.evaluate(`document.querySelector('.trip-map svg').getAttribute('viewBox')`);
  await page.evaluate(`document.querySelector('[data-zoom-in]').focus()`);
  await page.key('ArrowRight', 'ArrowRight');
  assert.notEqual(await page.evaluate(`document.querySelector('.trip-map svg').getAttribute('viewBox')`), from);
  await page.key('Enter', 'Enter');
  assert.ok(await page.evaluate(zoom) > 6);
  await page.evaluate(`document.querySelector('[data-zoom-reset]').focus()`);
  await page.key('Enter', 'Enter');
  assert.equal(await page.evaluate(zoom), 1);
  assert.ok(await page.evaluate(`document.activeElement.matches('[data-zoom-out]')`));
 });

 test('a slow second click, a third one and a drag right after a click open nothing', async () => {
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const at = `(() => { const r = (${dot}).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`;
  await open(desktop);
  const address = await page.evaluate('location.href');
  let [x, y] = await page.evaluate(at);
  await page.click(x, y); await wait(300);
  for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 2 });
  await wait(600);
  assert.equal(await page.evaluate('location.href'), address);
  assert.ok(await page.evaluate(zoom) > 2);
  [x, y] = await page.evaluate(at);
  await page.click(x, y, 3); await wait(600);
  assert.equal(await page.evaluate('location.href'), address);
 });

 test('zooming right after a click on a dot calls the link off, a click on another dot after a double click works', async () => {
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  await open(desktop);
  const address = await page.evaluate('location.href');
  const at = await page.evaluate(`(() => { const r = (${dot}).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  await page.click(...at); await wait(60);
  await page.click(...await page.evaluate(middle('[data-zoom-in]'))); await wait(600);
  assert.equal(await page.evaluate('location.href'), address);
  await page.click(...await page.evaluate(`(() => { const r = document.querySelector('[data-frame]').getBoundingClientRect(); return [r.right - 30, r.top + 30]; })()`), 2);
  await page.click(...await page.evaluate(middle('[data-zoom-reset]')));
  await page.click(...at);
  await page.until(`location.href !== '${address}'`);
  assert.match(await page.evaluate('location.href'), /korea-2026/);
 });

 test('a slow pinch works, also with the fingers on dots', async () => {
  await open(phone);
  const [x, y] = await page.evaluate(`(() => { const r = (${dot}).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  await page.touch(Array.from({ length: 61 }, (_, i) => [[x, y], [x + 40 + i, y]]));
  assert.ok(await page.evaluate(zoom) > 2, 'one finger on a dot');
  const spot = await page.evaluate(`(() => { const r = (${dot}).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  await page.touch(Array.from({ length: 30 }, (_, i) => [[spot[0] - 6 - i * 4, spot[1]], [spot[0] + 6 + i * 4, spot[1]]]));
  assert.ok(await page.evaluate(zoom) > 12, 'both on a dot that is laid out again');
 });

 test('a focused city keeps the focus and stays in view and in place', async () => {
  await open({ ...desktop, reducedMotion: false });
  await page.evaluate(`(${dot}).focus()`);
  const settled = () => new Promise(resolve => setTimeout(resolve, 400));
  await page.key('+', 'Equal'); await page.key('+', 'Equal'); await settled();
  assert.ok(Math.abs(await page.evaluate(zoom) - 6.25) < .01, 'quick presses add up');
  const inside = `(() => { const a = document.activeElement, r = a.getBoundingClientRect(), f = document.querySelector('[data-frame]').getBoundingClientRect(); return a.matches('.live a') && r.left > f.left && r.right < f.right && r.top > f.top && r.bottom < f.bottom; })()`;
  assert.ok(await page.evaluate(inside));
  const before = await page.evaluate('scrollY');
  // Far away, then on to a dot out of view.
  for (let i = 0; i < 4; i++) await page.key('ArrowRight', 'ArrowRight');
  await settled();
  await page.evaluate(`document.activeElement.blur()`);
  await page.key('Tab', 'Tab');
  await page.evaluate(`document.querySelector('.live a').focus()`);
  await settled();
  assert.ok(await page.evaluate(inside), 'brought into view');
  assert.equal(await page.evaluate('scrollY'), before);
  await page.key('0', 'Digit0'); await settled();
  assert.ok(await page.evaluate(`document.activeElement === ${dot}`), 'back on the whole map');
 });

 test('without JavaScript the whole map is there, with links and no buttons', async () => {
  await open({ ...desktop, script: false });
  const { root } = await page.send('DOM.getDocument');
  const { nodeId } = await page.send('DOM.querySelector', { nodeId: root.nodeId, selector: '[data-zoom][hidden]' });
  assert.ok(nodeId);
 });
});
