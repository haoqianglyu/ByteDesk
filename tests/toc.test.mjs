import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { currentSection, follow, READING_LINE } from '../src/lib/toc.ts';
import { posts } from './posts.mjs';

/** A page: heading positions from its top, its length and the window height. */
const page = (heads, length, height = 700) => {
 const max = Math.max(0, length - height);
 return { max, at: y => currentSection(heads.map(h => h - y), y, max, height) };
};
const walk = ({ max, at }) => Array.from({ length: Math.ceil(max) + 1 }, (_, y) => at(Math.min(y, max)));

test('nothing is current before the first section', () => {
 const long = page([500, 1500, 2500], 5000);
 assert.equal(long.at(0), -1);
 assert.equal(long.at(500 - READING_LINE - 1), -1);
 assert.equal(long.at(500 - READING_LINE), 0);
 assert.equal(page([300, 500], 600).at(0), -1, 'a page that does not scroll');
 assert.equal(currentSection([], 0, 0, 700), -1);
});

test('of several headings in the window, the last one read is current', () => {
 const close = page([500, 600, 700, 2000], 5000);
 assert.equal(close.at(450), 0);
 assert.equal(close.at(505), 1);
 assert.equal(close.at(700), 2);
 assert.equal(close.at(1500), 2, 'a long section stays current to its end');
});

test('sections too close to the end still take their turn, in order, and the last one is current at the end', () => {
 for (const [heads, length] of [[[500, 1500, 2700, 2800, 2900], 3000], [[200, 400, 600], 900], [[500, 1500, 2500], 5000], [[500, 750], 760]]) {
  const seen = walk(page(heads, length));
  assert.equal(seen.at(-1), heads.length - 1, `${heads}: the last section at the end`);
  for (let i = 1; i < seen.length; i++) assert.ok(seen[i] >= seen[i - 1], `${heads}: never steps back at ${i}`);
  if (length > 1000) assert.deepEqual([...new Set(seen)], [-1, ...heads.keys()], `${heads}: none is skipped`);
 }
});

test('the end of the page may bounce past its limits', () => {
 const { max, at } = page([500, 1500, 2900], 3000);
 assert.equal(at(max + 80), 2); assert.equal(at(-80), -1);
});

test('the page growing at its end never moves the mark backwards while scrolling down', () => {
 // xiaobu-diary-15 in a tall window: the comments add 305px once they are near.
 const heads = [500, 1300, 1900, 2200, 2500], height = 1400;
 let current = -1, seen = [];
 for (let y = 0, last = 0; y <= 1700; y += 20) {
  const length = y > 900 ? 3105 : 2800;
  current = follow(page(heads, length, height).at(Math.min(y, length - height)), current, y - last); last = y;
  seen.push(current);
 }
 assert.deepEqual(seen, [...seen].sort((a, b) => a - b));
 assert.equal(seen.at(-1), 4);
 assert.equal(follow(5, 3, -10), 3, 'nor forwards while scrolling up');
 assert.equal(follow(2, 4, 0), 2, 'a resize starts afresh');
});

test('contents are plain links in the HTML and nothing is marked before the script runs', () => {
 for (const post of posts) {
  const toc = readFileSync(`dist/${post.locale}/posts/${post.key}/index.html`, 'utf8').match(/<aside class="toc">[\s\S]*?<\/aside>/)?.[0];
  if (!toc) continue;
  assert.doesNotMatch(toc, /aria-current/);
 }
});
