// Grey stand-in photos for checking the travel layout locally (`npm run dev:placeholder`).
// Markdown: `![照片说明](placeholder:1500x1000)`. Never active in a normal build.
export function placeholderImage(src) {
  const [, width, height] = src.match(/^placeholder:(\d+)x(\d+)$/) ?? [];
  if (!width) throw new Error(`Invalid placeholder image "${src}", expected placeholder:<width>x<height>`);
  const w = Number(width), h = Number(height), size = Math.round(Math.min(w, h) / 14);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="#8b8f98"/><path d="M0 0L${w} ${h}M${w} 0L0 ${h}" stroke="#a5a9b1" stroke-width="2"/><rect x="1" y="1" width="${w - 2}" height="${h - 2}" fill="none" stroke="#5d616a" stroke-width="${Math.max(4, Math.round(size / 10))}"/><text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" font-size="${size}" fill="#fff">${w}×${h}</text></svg>`;
  return { src: `data:image/svg+xml,${encodeURIComponent(svg)}`, width: w, height: h };
}
