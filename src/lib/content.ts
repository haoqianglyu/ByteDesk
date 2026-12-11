import { getCollection, type CollectionEntry } from 'astro:content';
import type { Locale, Category } from './i18n';
import { imageUrl } from './images';
export { imageUrl } from './images';
export type Post = CollectionEntry<'posts'>;
export type PostCard = { title: string; description: string; slug: string; category: Category; date: string; tags: string[]; cover?: string; coverAlt?: string; featured: boolean; sample: boolean; minutes: number; sourceLocale: Locale; series?: string; seriesOrder?: number; place?: { id: string; name: string; region: string; longitude: number; latitude: number } };
export const postUrl = (locale: Locale, key: string) => `/${locale}/posts/${key}/`;
export async function publishedPosts() {
  // Same-day ties: a consistent total order (series id, then the later part first); posts outside a series keep collection order among themselves.
  return (await getCollection('posts', ({ data }) => !data.draft)).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf()
    || (a.data.series ?? '').localeCompare(b.data.series ?? '')
    || (b.data.seriesOrder ?? 0) - (a.data.seriesOrder ?? 0));
}
export function forLocale(posts: Post[], locale: Locale) {
  const keys = [...new Set(posts.map(p => p.data.translationKey))];
  return keys.map(key => posts.find(p => p.data.translationKey === key && p.data.locale === locale) ?? posts.find(p => p.data.translationKey === key)!).sort((a,b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export function card(post: Post): PostCard {
  const d = post.data;
  return { title: d.title, description: d.description, slug: d.translationKey, category: d.category, date: d.date.toISOString(), tags: d.tags, cover: imageUrl(d.cover), coverAlt: d.coverAlt, featured: d.featured, sample: d.sample, minutes: d.minutes, sourceLocale: d.locale, series: d.series, seriesOrder: d.seriesOrder, place: d.place };
}
