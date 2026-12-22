import { placeholderImage } from './placeholder.mjs';
import imageManifest from '../../R2_IMAGES.json';
export function imageUrl(path?: string) {
  if (!path) return undefined;
  if (path.startsWith('/') || path.startsWith('https://')) return path;
  const base = import.meta.env.PUBLIC_IMAGE_BASE_URL || imageManifest.publicBaseUrl;
  if (!base) throw new Error(`PUBLIC_IMAGE_BASE_URL is required for R2 image: ${path}`);
  return `${base.replace(/\/$/, '')}/${path}`;
}
/** Pixel size of an R2 image from R2_IMAGES.json, when the manifest has it. */
export function imageSize(path?: string) {
  const entry = path && imageManifest.objects.find(o => o.key === path);
  return entry && 'width' in entry && entry.width && entry.height ? { width: entry.width as number, height: entry.height as number } : undefined;
}
/** Address and size of a cover; a placeholder build may use `placeholder:1500x1000`. */
export function coverImage(path: string) {
  if (path.startsWith('placeholder:')) return placeholderImage(path);
  const size = imageSize(path);
  if (!size) throw new Error(`No size for ${path} in R2_IMAGES.json, add it with scripts/r2-manifest-add.mjs`);
  return { src: imageUrl(path)!, ...size };
}
