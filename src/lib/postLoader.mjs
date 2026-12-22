import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { glob } from 'astro/loaders';

/**
 * Astro's Markdown loader with two gaps closed. It only logs a post that fails to render and publishes it empty: here
 * a build stops instead. And it caches rendered posts by their own text: photo sizes come from R2_IMAGES.json, so a
 * change there renders them again.
 * @param {string | string[]} pattern
 * @returns {import('astro/loaders').Loader}
 */
export function posts(pattern) {
 const base = glob({ pattern, base: '.' });
 return { ...base, name: 'bytedesk-posts', async load(context) {
  const digest = createHash('sha256').update(readFileSync('R2_IMAGES.json')).digest('hex');
  if (context.meta.get('images') !== digest) { context.store.clear(); context.meta.set('images', digest); }
  await base.load(context);
  const failed = context.store.values().filter(entry => !entry.rendered);
  if (!failed.length || context.watcher) return;
  // A failed post is not kept, or the next run would take the empty version from the cache. A draft may stay unfinished.
  for (const entry of failed) context.store.delete(entry.id);
  const live = failed.filter(({ data }) => !data.draft && !data.sample);
  if (live.length) throw new Error(`Could not render ${live.map(entry => entry.filePath).join(', ')}; the reason is logged above.`);
 } };
}
