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
/** First day of a trip; the date of the post when it has none. */
export const tripStart = ({ data }: Post) => data.trip?.[0] ?? data.stops[0]?.date ?? data.date;
export const tripCityNames = ({ data }: Post) => [...new Set(data.stops.map(stop => stop.city ?? stop.name))];
/** Trips by when they were made, not when they were written up, latest first; by address when two start on the same day. */
export const byTripDate = (posts: Post[]) => [...posts].sort((a, b) => tripStart(b).valueOf() - tripStart(a).valueOf()
  || (a.data.translationKey < b.data.translationKey ? -1 : 1));
