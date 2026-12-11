// Sätteri hast plugin: Markdown images on the R2 image host get width and height
// from R2_IMAGES.json, plus lazy loading, so the page reserves space before the
// photo loads. An R2 image missing from the manifest fails the build; record it
// with `node scripts/r2-manifest-add.mjs <key-prefix> <files…>` after uploading.
import { readFileSync } from 'node:fs';

export function r2ImageSizes() {
  const manifest = JSON.parse(readFileSync(new URL('../../R2_IMAGES.json', import.meta.url), 'utf8'));
  const origins = new Set([manifest.publicBaseUrl, process.env.PUBLIC_IMAGE_BASE_URL].filter(Boolean).map(u => new URL(u).origin));
  const sizes = new Map(manifest.objects.filter(o => o.width && o.height).map(o => [o.key, o]));
  return {
    name: 'bytedesk-r2-image-sizes',
    element: {
      filter: ['img'],
      visit(node, ctx) {
        const src = node.properties?.src;
        if (typeof src !== 'string') return;
        let url;
        try { url = new URL(src); } catch { return; }
        if (!origins.has(url.origin)) return;
        const key = decodeURIComponent(url.pathname.slice(1));
        const entry = sizes.get(key);
        if (!entry) throw new Error(`R2 image "${key}" has no width/height in R2_IMAGES.json (run scripts/r2-manifest-add.mjs)`);
        ctx.setProperty(node, 'width', String(entry.width));
        ctx.setProperty(node, 'height', String(entry.height));
        if (!node.properties.loading) ctx.setProperty(node, 'loading', 'lazy');
        if (!node.properties.decoding) ctx.setProperty(node, 'decoding', 'async');
      },
    },
  };
}
