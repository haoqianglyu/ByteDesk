import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HEIGHT, WIDTH, landPath, mapDots, position, tripCities } from '../src/lib/tripMap.mjs';
import { WHOLE, centreOn, inView, maxZoom, panBy, zoomAt, zoomToward } from '../src/lib/mapView.mjs';
import { markdownToHtml } from 'satteri';
import { photos } from '../src/lib/photos.mjs';
import { dayLabel, timeline } from '../src/lib/timeline.mjs';

const stop = (city, lat, lon, name = city) => ({ name, city, lat, lon });
const seoul = stop('首尔', 37.55, 126.98), busan = stop('釜山', 35.16, 129.17), tokyo = stop('东京', 35.68, 139.69), la = stop('洛杉矶', 34.05, -118.24);

test('the Pacific is in the middle and the land is small enough to put in the page', () => {
 const [korea] = position(127, 37), [america] = position(-118, 34);
 assert.ok(korea < .5 && america > .5);
 for (const [lon, lat] of [[-22, 64], [18, -34], [175, -37], [-71, -54]]) for (const part of position(lon, lat)) assert.ok(part > 0 && part < 1, `${lon},${lat}`);
 assert.ok(landPath().length < 40_000);
 assert.doesNotMatch(landPath(), /NaN|undefined|e-/);
 // Relative steps end where they should: every point stays on the map.
 for (const ring of landPath().split('z').filter(Boolean)) {
  const [x0, y0, ...steps] = ring.match(/-?\d*\.?\d+/g).map(Number);
  let x = x0, y = y0;
  for (let i = 0; i < steps.length; i += 2) { x += steps[i]; y += steps[i + 1]; assert.ok(x > -1 && x < WIDTH + 1 && y > -60 && y < HEIGHT + 60); }
 }
});

test('a city is the middle of its stops, whatever trip they belong to', () => {
 const cities = tripCities([{ key: 'a', stops: [stop('甲', 10, 20, 'x'), stop('甲', 20, 40, 'y')] }, { key: 'b', stops: [{ name: '乙', lat: 0, lon: 0 }] }]);
 assert.deepEqual(cities, [{ name: '甲', trips: ['a'], lat: 15, lon: 30 }, { name: '乙', trips: ['b'], lat: 0, lon: 0 }]);
 assert.equal(Math.abs(tripCities([{ key: 'a', stops: [stop('斐济', -17, 179, 'x'), stop('斐济', -17, -179, 'y')] }])[0].lon), 180);
});

test('close cities share a dot, a city seen on several trips counts them', () => {
 const korea = { key: 'korea', stops: [seoul, busan] };
 const [only, ...rest] = mapDots([korea], 640);
 assert.equal(rest.length, 0);
 assert.deepEqual([only.name, only.shown, only.trips, only.hit], ['首尔 · 釜山', true, ['korea'], 44]);
 const dots = mapDots([korea, { key: 'us', stops: [la, tokyo] }, { key: 'japan', stops: [tokyo] }], 640);
 assert.deepEqual(dots.map(dot => [dot.name, dot.trips.length]).sort(), [['东京', 2], ['洛杉矶', 1], ['首尔 · 釜山', 1]].sort());
});

test('dots, touch areas and names never overlap, however many trips', () => {
 const trips = Array.from({ length: 40 }, (_, i) => ({ key: `t${i}`, stops: [stop(`城市${i}`, (i * 37) % 110 - 45, (i * 71) % 360 - 180)] }));
 for (const width of [320, 640]) {
  const apart = width === 320 ? 25 : 0, dots = mapDots(trips, width, { apart });
  assert.ok(dots.every(dot => dot.hit >= apart));
  assert.equal(dots.flatMap(dot => dot.cities).length, 40, 'no city is lost');
  for (const [i, a] of dots.entries()) for (const b of dots.slice(i + 1)) {
   const dx = Math.abs(a.left - b.left) * width, dy = Math.abs(a.top - b.top) * width * HEIGHT / WIDTH;
   assert.ok(Math.hypot(dx, dy) >= a.r + b.r, `${a.name} / ${b.name}`);
   assert.ok(Math.max(dx, dy) + 1 >= (a.hit + b.hit) / 2, `${a.name} / ${b.name}: touch areas`);
  }
 }
});

test('zooming keeps the place under the pointer, stays on the map and finds the nearest city', () => {
 const view = zoomAt(WHOLE, 4, 8, .3, .6);
 assert.ok(Math.abs(view.x + .3 / 4 - .3) < 1e-9 && Math.abs(view.y + .6 / 4 - .6) < 1e-9);
 assert.deepEqual(panBy(view, 99, 99), { k: 4, x: 0, y: 0 });
 assert.deepEqual(zoomAt(view, .5, 8), WHOLE);
 assert.equal(zoomAt(view, 99, maxZoom(640)).k, 8);
 const place = { x: .1, y: .1 };
 assert.ok(!inView(place, zoomAt(WHOLE, 4, 8)) && inView(place, zoomToward(WHOLE, 4, 8, [place, { x: .9, y: .95 }])));
 assert.ok(inView(place, centreOn(view, place)));
});

test('cities come apart as the map grows, each in its own place', () => {
 const korea = [{ key: 'korea', stops: [seoul, busan] }];
 assert.equal(mapDots(korea, 640).length, 1);
 const dots = mapDots(korea, 640 * 4);
 assert.deepEqual(dots.map(dot => dot.name), ['首尔', '釜山']);
 for (const [i, city] of [seoul, busan].entries()) { const [x, y] = position(city.lon, city.lat); assert.ok(Math.abs(dots[i].left - x) < 1e-4 && Math.abs(dots[i].top - y) < 1e-4); }
 const fine = readFileSync('dist/maps/land-50m.svg', 'utf8');
 assert.ok(fine.length > 100_000 && fine.length < 400_000);
 assert.doesNotMatch(fine, /NaN|undefined|e-/);
});

const page = (md, stops, category = 'travel') => markdownToHtml(md, { hastPlugins: [photos({ manifest: { publicBaseUrl: 'https://img.test', objects: [] }, placeholders: true }), timeline()], data: { astro: { frontmatter: { category, stops } } }, fileURL: new URL('file:///posts/zh/a.md') }).html.replace(/>\s+</g, '><');

test('each section of a trip is a cell with its name, city and date', () => {
 const meta = (md, stops) => [...page(md, stops).matchAll(/<h2[^>]*>([^<]*)<\/h2><p class="stop-meta">([^<]*)</g)].map(m => [m[1], m[2]]);
 assert.deepEqual(meta('## 甲\n\n## 别的', [{ name: '甲', city: '乙', date: '2026-10-29' }]), [['甲', '乙 · 10 月 29 日']]);
 assert.deepEqual(meta("## Fisherman's Wharf", [{ name: "Fisherman's Wharf", date: '2026-10-29' }]).map(m => m[1]), ['10 月 29 日']);
 const twice = [{ name: '甲', city: '乙', date: '2026-10-20' }, { name: '甲', city: '乙', date: '2026-10-22' }];
 assert.deepEqual(meta('## 甲', twice), [['甲', '乙 · 10 月 20 日、10 月 22 日']]);
 assert.deepEqual(meta('## 甲\n\n## 甲', twice), [['甲', '乙 · 10 月 20 日'], ['甲', '乙 · 10 月 22 日']]);
 assert.throws(() => page('## 乙', [{ name: '甲', date: '2026-10-29' }]), /needs one/);
 assert.equal(dayLabel(new Date('2026-11-01'), true), 'Nov 1');
});

test('a cell holds the words, then every photo in order; the first place of a day is marked', () => {
 const p = n => `![图 ${n}](placeholder:900x120${n})`;
 const out = page(`开头\n\n## 甲\n\n文字 [链接](https://a.b)\n\n${p(1)}\n${p(2)}\n\n${p(3)}\n\n结尾\n\n## 乙\n\n只有文字\n\n## 丙\n\n${p(4)}`, [{ name: '甲', date: '2026-01-01' }, { name: '乙', date: '2026-01-01' }, { name: '丙', date: '2026-01-02' }]);
 assert.match(out, /^\s*<p>开头<\/p>\s*<section class="stop day with-photos">/);
 assert.deepEqual([...out.matchAll(/<section class="([^"]*)"/g)].map(m => m[1]), ['stop day with-photos', 'stop', 'stop day with-photos']);
 assert.match(out, /<div class="stop-text"><p>文字 <a href="https:\/\/a\.b">链接<\/a><\/p><p>结尾<\/p><\/div><div class="stop-photos"><figure/);
 assert.deepEqual([...out.matchAll(/<figcaption>([^<]*)</g)].map(m => m[1]), ['图 1', '图 2', '图 3', '图 4']);
 assert.equal((out.match(/loading="lazy"/g) || []).length, 4);
 assert.doesNotMatch(out, /photo-pair/);
 for (const mixed of [`- ${p(1)}`, `> ${p(1)}`, `一句 ${p(1)} 话`, `[${p(1)}](https://a.b)`, '<figure><img src="/a.jpg" alt=""></figure>']) assert.throws(() => page(`## 甲\n\n${mixed}\n\n${p(2)}`), /line of its own/, mixed);
 const noted = page(`## 甲\n\n文字[^1]\n\n${p(1)}\n\n[^1]: 注`);
 assert.match(noted, /<\/section><section[^>]*footnotes/, 'footnotes stay outside the last place');
 assert.doesNotMatch(page(`## 甲\n\n${p(1)}`, undefined, 'daily'), /section/, 'other posts stay as they are');
});

test('the travel page shows the map with working links before any script runs', () => {
 for (const locale of ['zh', 'en']) {
  const html = readFileSync(`dist/${locale}/category/travel/index.html`, 'utf8');
  const map = html.match(/<nav class="trip-map"[\s\S]*?<\/nav>/)?.[0];
  assert.ok(map, locale);
  assert.ok(html.indexOf(map) < html.indexOf('data-rows'), 'above the list');
  // One trip on a dot links to its post, several to the filtered list.
  assert.ok([...map.matchAll(/data-trips="([^"]*)"/g)].some(m => m[1].split(' ').includes('korea-2026')));
  for (const [, href] of map.matchAll(/href="([^"]*)"/g)) assert.match(href, new RegExp(`^/${locale}/(posts/[^/]+/$|category/travel/\\?city=.+#trips$)`));
  assert.ok(html.includes('id="trips"'));
 }
});
