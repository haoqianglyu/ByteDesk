import { getCollection, type CollectionEntry } from 'astro:content';
import type { Locale } from './i18n';
export type Post = CollectionEntry<'posts'>;
export const postUrl = (locale: Locale, key: string) => `/${locale}/posts/${key}/`;
export async function publishedPosts() {
  // Same-day ties: a consistent total order (series id, then the later part first); posts outside a series keep collection order among themselves.
  return (await getCollection('posts', ({ data }) => !data.draft && !data.sample)).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf()
    || (a.data.series ?? '').localeCompare(b.data.series ?? '')
    || (b.data.seriesOrder ?? 0) - (a.data.seriesOrder ?? 0));
}
/** One post per translationKey, in the page's language when it exists, else the original. */
export function forLocale(posts: Post[], locale: Locale) {
  const keys = [...new Set(posts.map(p => p.data.translationKey))];
  return keys.map(key => posts.find(p => p.data.translationKey === key && p.data.locale === locale) ?? posts.find(p => p.data.translationKey === key)!).sort((a,b) => b.data.date.valueOf() - a.data.date.valueOf());
}
