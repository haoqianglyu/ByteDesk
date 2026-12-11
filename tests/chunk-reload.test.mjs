import test from 'node:test';
import assert from 'node:assert/strict';
import { isChunkLoadError, reloadForStaleChunk, importFresh } from '../src/lib/chunkReload.ts';

const memory = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

test('recognises stale-chunk errors from each browser', () => {
 assert.ok(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: https://x/_astro/earthScene.abc.js')));
 assert.ok(isChunkLoadError(new TypeError('Importing a module script failed.')));
 assert.ok(isChunkLoadError(new TypeError('error loading dynamically imported module')));
 assert.ok(!isChunkLoadError(new Error('WebGL context lost')));
});

test('reloads once, then not again within the cooldown', () => {
 const storage = memory(); let reloads = 0; const reload = () => reloads++;
 const err = new TypeError('Importing a module script failed.');
 assert.equal(reloadForStaleChunk(err, storage, reload, 1_000_000), true);
 assert.equal(reloadForStaleChunk(err, storage, reload, 1_010_000), false, 'no loop right after a reload');
 assert.equal(reloadForStaleChunk(err, storage, reload, 1_100_000), true, 'a later deploy can reload again');
 assert.equal(reloads, 2);
 assert.equal(reloadForStaleChunk(new Error('other'), storage, reload, 2_000_000), false);
});

test('importFresh passes through results and non-chunk errors', async () => {
 assert.equal(await importFresh(async () => 42), 42);
 await assert.rejects(importFresh(async () => { throw new Error('boom'); }), /boom/);
});
