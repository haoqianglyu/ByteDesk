// Record local image files that were uploaded to R2 in R2_IMAGES.json
// (key, bytes, SHA-256, pixel width/height). Article images need width and
// height so the page can reserve space before the photo loads.
//
// Usage: node scripts/r2-manifest-add.mjs <r2-key-prefix> <file> [<file> ...]
// Example: node scripts/r2-manifest-add.mjs make/2026/2026-12-05-xiaobu-01 ~/photos/01-toy.jpg
// The object key is <prefix>/<file name>. Existing entries with the same key are replaced.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename } from 'node:path';

// Browsers turn a photo by its EXIF orientation, so 5 to 8 (a phone held upright) swap width and height.
function exifOrientation(app1) {
  if (app1.toString('latin1', 0, 6) !== 'Exif\0\0') return undefined;
  const tiff = app1.subarray(6), little = tiff.toString('latin1', 0, 2) === 'II';
  const u16 = at => little ? tiff.readUInt16LE(at) : tiff.readUInt16BE(at);
  const ifd = little ? tiff.readUInt32LE(4) : tiff.readUInt32BE(4);
  for (let n = 0, at = ifd + 2; n < u16(ifd); n++, at += 12) if (u16(at) === 0x0112) return u16(at + 8);
}

function jpegSize(buf) {
  let i = 2, turned = false;
  while (i < buf.length) {
    if (buf[i] !== 0xff) throw new Error('Invalid JPEG marker');
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker === 0xe1) { try { turned ||= exifOrientation(buf.subarray(i + 4, i + 2 + len)) >= 5; } catch { /* unreadable EXIF: not turned */ } }
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      const height = buf.readUInt16BE(i + 5), width = buf.readUInt16BE(i + 7);
      return turned ? { width: height, height: width } : { width, height };
    }
    i += 2 + len;
  }
  throw new Error('JPEG size not found');
}

function imageSize(buf) {
  if (buf[0] === 0x89 && buf.toString('ascii', 1, 4) === 'PNG') return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  if (buf[0] === 0xff && buf[1] === 0xd8) return jpegSize(buf);
  throw new Error('Only JPEG and PNG are supported');
}

const [prefix, ...files] = process.argv.slice(2);
if (!prefix || !files.length) {
  console.error('Usage: node scripts/r2-manifest-add.mjs <r2-key-prefix> <file> [<file> ...]');
  process.exit(1);
}
const manifest = JSON.parse(readFileSync('R2_IMAGES.json', 'utf8'));
for (const file of files) {
  const buf = readFileSync(file);
  const key = `${prefix.replace(/\/$/, '')}/${basename(file)}`;
  const entry = { key, bytes: buf.length, sha256: createHash('sha256').update(buf).digest('hex'), ...imageSize(buf) };
  manifest.objects = manifest.objects.filter(o => o.key !== key);
  manifest.objects.push(entry);
  console.log(`${key} ${entry.width}x${entry.height} ${entry.bytes} bytes`);
}
writeFileSync('R2_IMAGES.json', `${JSON.stringify(manifest, null, 2)}\n`);
