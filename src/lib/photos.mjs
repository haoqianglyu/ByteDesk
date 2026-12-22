// Sätteri hast plugin for Markdown images.
//
//   ![说明](https://img.haoqianglyu.com/travel/2027/.../01.jpg)
//
// A paragraph that only holds images becomes figures: one image per figure, two images on adjacent lines
// become a side-by-side pair. The alt text is also the caption; `![描述](url "说明")` gives a separate caption;
// `![](url)` shows none, and `![描述](url " ")` neither, but keeps the description for screen readers.
// A photo on its own line directly under a line of text works too. An image inside a sentence, a list or a quote
// stays where it is, at most as wide as the text.
// Images are never cropped: width and height come from R2_IMAGES.json, so the page also reserves the space.
// An R2 image missing from the manifest fails the build (see src/lib/postLoader.mjs); record it with
// `node scripts/r2-manifest-add.mjs <key-prefix> <files…>` after uploading.
//
// In travel posts the first landscape photo after each place heading is wide (52rem); everything else keeps
// the text column. See docs/加一篇游记.md.
import { readFileSync } from 'node:fs';
import { placeholderImage } from './placeholder.mjs';

const el = (tagName, properties, children = []) => ({ type: 'element', tagName, properties, children });
const text = value => ({ type: 'text', value });
const blank = node => node.type === 'text' ? !node.value.trim() : node.type === 'element' && node.tagName === 'br';
const isImage = node => node.type === 'element' && node.tagName === 'img';
const hasImage = node => isImage(node) || (node.children ?? []).some(hasImage);
const lineStart = node => !node || (node.type === 'text' ? /\n[ \t]*$/.test(node.value) : isImage(node) || node.tagName === 'br');
const lineEnd = node => !node || (node.type === 'text' ? /^[ \t]*\n/.test(node.value) : isImage(node) || node.tagName === 'br');

/** Cuts a paragraph into runs of text and of photos that stand on their own lines. */
function runs(children) {
  const out = [];
  children.forEach((child, i) => {
    if (blank(child) && out.at(-1)?.photos) return;
    const photo = isImage(child) && lineStart(children[i - 1]) && lineEnd(children[i + 1]);
    if (out.at(-1)?.photos !== photo) out.push({ photos: photo, nodes: [] });
    out.at(-1).nodes.push(child);
  });
  return out.filter(run => run.photos || !run.nodes.every(blank));
}

export function photos({ manifest = JSON.parse(readFileSync(new URL('../../R2_IMAGES.json', import.meta.url), 'utf8')), placeholders = process.env.BYTEDESK_PLACEHOLDERS === '1' } = {}) {
  const origins = new Set([manifest.publicBaseUrl, process.env.PUBLIC_IMAGE_BASE_URL].filter(Boolean).map(u => new URL(u).origin));
  const sizes = new Map(manifest.objects.filter(o => o.width && o.height).map(o => [o.key, o]));

  function resolve(src) {
    if (placeholders && src.startsWith('placeholder:')) return placeholderImage(src);
    let url;
    try { url = new URL(src); } catch { return { src }; }
    if (!origins.has(url.origin)) return { src };
    const key = decodeURIComponent(url.pathname.slice(1));
    const entry = sizes.get(key);
    if (!entry) throw new Error(`R2 image "${key}" has no width/height in R2_IMAGES.json (run scripts/r2-manifest-add.mjs)`);
    return { src, width: entry.width, height: entry.height };
  }

  return ({ fileURL }) => {
    const english = !!fileURL?.pathname.includes('/en/');
    let travelPost = false;
    let wideUsed = false;

    function photo(node) {
      const { alt = '', title, ...rest } = node.properties;
      const image = resolve(String(rest.src ?? ''));
      const caption = title?.trim() ?? alt;
      const ratio = image.width && image.height ? image.width / image.height : undefined;
      const img = el('img', { ...rest, src: image.src, alt: alt || caption || (english ? 'Photo' : '照片'),
        ...(ratio && { width: String(image.width), height: String(image.height) }), loading: rest.loading ?? 'lazy', decoding: rest.decoding ?? 'async' });
      return { img, caption, ratio };
    }
    function figure({ img, caption, ratio }, { paired = false } = {}) {
      const portrait = ratio !== undefined && ratio < 1;
      let kind = portrait ? 'portrait' : 'landscape';
      if (travelPost && !paired && ratio >= 1.2 && !wideUsed) { kind += ' wide'; wideUsed = true; }
      return el('figure', { className: ['photo', ...kind.split(' ')], ...(ratio && { style: `--ratio:${Number(ratio.toFixed(4))}` }) },
        [img, ...(caption ? [el('figcaption', {}, [text(caption)])] : [])]);
    }
    /** Images that stay inline still get their size, so a missing R2 record fails the build here as well. */
    function sizeInline(node, ctx) {
      if (isImage(node)) { ctx.replaceNode(node, photo(node).img); return; }
      for (const child of node.children ?? []) if (hasImage(child)) sizeInline(child, ctx);
    }
    const sized = node => isImage(node) ? photo(node).img : hasImage(node) ? { ...node, children: node.children.map(sized) } : node;
    function figures(nodes) {
      const items = nodes.map(photo), out = [];
      for (let i = 0; i < items.length; i += 2) {
        const pair = items.slice(i, i + 2);
        out.push(pair.length === 2
          ? el('div', { className: ['photo-pair', ...(pair.every(p => p.ratio < 1) ? ['portraits'] : [])] }, pair.map(p => figure(p, { paired: true })))
          : figure(pair[0]));
      }
      return out;
    }
    return {
      name: 'bytedesk-photos',
      before(root, ctx) {
        travelPost = ctx.data.astro?.frontmatter?.category === 'travel';
        for (const node of root.children) {
          if (node.type !== 'element') continue;
          if (node.tagName === 'h2') wideUsed = false;
          if (!hasImage(node)) continue;
          if (node.tagName !== 'p') { sizeInline(node, ctx); continue; }
          const content = node.children.filter(child => !blank(child));
          const parts = content.every(isImage) ? [{ photos: true, nodes: content }] : runs(node.children);
          if (!parts.some(part => part.photos)) { sizeInline(node, ctx); continue; }
          ctx.replaceNode(node, parts.flatMap(part => part.photos ? figures(part.nodes)
            : [el('p', {}, part.nodes.map(sized))]));
        }
      },
    };
  };
}
