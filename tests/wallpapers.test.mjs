import test from 'node:test';
import assert from 'node:assert/strict';
import { wallpapers, savedWallpaper, ambientStyle } from '../src/lib/wallpapers.ts';

test('every wallpaper has an ambient colour set for the backdrop', () => {
 for (const { id } of wallpapers) {
  const style = ambientStyle(id);
  assert.deepEqual(Object.keys(style), ['--amb-base', '--amb-1', '--amb-2', '--amb-3']);
  for (const color of Object.values(style)) assert.match(color, /^#[0-9a-f]{6}$/);
 }
});

test('saved wallpaper falls back to the solar system for unknown values', () => {
 assert.equal(savedWallpaper('campfire'), 'campfire');
 assert.equal(savedWallpaper('nope'), 'solar');
 assert.equal(savedWallpaper(null), 'solar');
});
