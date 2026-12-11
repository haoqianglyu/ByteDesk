import type { Locale } from './i18n';
import { imageUrl } from './images';

// Official App Store listing (id6823873482). The product page /letterfold/ is a static file in public/.
export const letterfoldStoreUrls: Record<Locale, string> = {
 zh: 'https://apps.apple.com/cn/app/id6823873482',
 en: 'https://apps.apple.com/us/app/id6823873482',
};
export function letterfoldContent(locale: Locale) {
 const zh = locale === 'zh';
 return {
  title: zh ? '折信 · Letterfold' : 'Letterfold',
  tagline: zh ? '一本合上才能读懂的书。' : 'A puzzle book you solve by closing it.',
  description: zh ? '我做的一本解谜书 App。每一页都藏着一句话，要把书合上，才看得懂。' : 'A puzzle book app I made. Every page hides a message that only makes sense once you close the book.',
  // The static page reads ?lang to pick its preview language. It is not an Astro page, so links need data-astro-reload.
  href: `/letterfold/?lang=${locale}`,
  storeUrl: letterfoldStoreUrls[locale],
  storeRegion: zh ? '中国区 App Store' : 'U.S. App Store',
  icon: imageUrl('projects/letterfold/icon.jpg')!,
  poster: `/letterfold/preview-${locale}.jpg`,
  video: `/letterfold/preview-${locale}.mp4`,
 };
}
