import { getCollection, type CollectionEntry } from 'astro:content';
import { isoDate, type Locale } from './i18n';
export type Post = CollectionEntry<'posts'>;
export const postUrl = (locale: Locale, key: string) => `/${locale}/posts/${key}/`;
export async function publishedPosts() {
  // Same-day ties: a consistent total order (series id, then the later part first); posts outside a series keep collection order among themselves.
  return (await getCollection('posts', ({ data }) => !data.draft && !data.sample)).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf()
    || (a.data.series ?? '').localeCompare(b.data.series ?? '')
    || (b.data.seriesOrder ?? 0) - (a.data.seriesOrder ?? 0));
}
/** First and last day of a trip. src/content.config.ts makes sure there is one. */
const tripDays = ({ data }: Post) => data.trip ?? [data.stops[0]!.date, data.stops.at(-1)!.date] as const;
/** The day a reader sees and lists are sorted by: a trip shows when it was made, never when it was written up (that date is only for RSS). */
export const shownDate = (post: Post) => post.data.category === 'travel' ? tripDays(post)[0] : post.data.date;
/** 「2026-10-29 – 11-02」 in parts: `end` is missing for a single day and other posts, and has its year when the trip crosses into it. */
export function shownDays(post: Post): { start: string; end?: string; crossesYear: boolean } {
  const start = isoDate(shownDate(post)), end = post.data.category === 'travel' ? isoDate(tripDays(post)[1]) : start;
  const crossesYear = end.slice(0, 4) !== start.slice(0, 4);
  return { start, end: end === start ? undefined : crossesYear ? end : end.slice(5), crossesYear };
}
/** One post per translationKey, in the page's language when it exists, else the original; latest first. */
export function forLocale(posts: Post[], locale: Locale) {
  const keys = [...new Set(posts.map(p => p.data.translationKey))];
  return keys.map(key => posts.find(p => p.data.translationKey === key && p.data.locale === locale) ?? posts.find(p => p.data.translationKey === key)!).sort((a, b) => shownDate(b).valueOf() - shownDate(a).valueOf());
}
export const tripCityNames = ({ data }: Post) => [...new Set(data.stops.map(stop => stop.city ?? stop.name))];
/** Trips by when they were made, not when they were written up, latest first; by address when two start on the same day. */
export const byTripDate = (posts: Post[]) => [...posts].sort((a, b) => shownDate(b).valueOf() - shownDate(a).valueOf()
  || (a.data.translationKey < b.data.translationKey ? -1 : 1));
