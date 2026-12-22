// Things being made (制造) and the diary of each: one file per thing in src/content/making/, the file name is its id.
// Posts join it with `series` and `seriesOrder` frontmatter. How to add one: docs/加一样东西.md.
// Kept free of `astro:` imports so tests can load it directly with Node.
import { z } from 'astro/zod';
import type { Locale } from './i18n';
import { readMaking } from './making.mjs';

const text = z.strictObject({ zh: z.string().min(1), en: z.string().min(1) });
export const makingSchema = z.strictObject({
  /** Month it was started: dates and sorts the list. */
  started: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'expected YYYY-MM'),
  /** `name` and `summary` are for lists, `title` and `intro` for its own page. */
  name: text, summary: text, title: text, intro: text,
  /** Extra line under the photo on its page. */
  note: text.optional(),
  /** R2 object key; the size comes from R2_IMAGES.json. */
  cover: z.string().min(1), coverAlt: text,
  progress: z.strictObject({ stage: text, goal: text }).optional(),
  /** Announced posts that are not written yet. With `order`, one disappears once a post with that `seriesOrder` is published. */
  upcoming: z.array(z.strictObject({ title: text, order: z.number().int().positive().optional() })).default([]),
});
export type SeriesDefinition = z.infer<typeof makingSchema> & { id: string };
export type SeriesUpcoming = SeriesDefinition['upcoming'][number];

declare const process: { env: Record<string, string | undefined> };
export const seriesDefinitions: SeriesDefinition[] = readMaking(['src/content/making', ...(process.env.BYTEDESK_PLACEHOLDERS === '1' ? ['tests/placeholder/making'] : [])], makingSchema);

export const seriesIds = seriesDefinitions.map(s => s.id) as [string, ...string[]];
export const seriesById = (id: string | undefined): SeriesDefinition | undefined => seriesDefinitions.find(s => s.id === id);
export const seriesUrl = (locale: Locale, id: string) => `/${locale}/making/${id}/`;
export const makingUrl = (locale: Locale) => `/${locale}/making/`;

export type SeriesSource = { translationKey: string; locale: string; title: string; date: Date; draft?: boolean; series?: string; seriesOrder?: number };
export type SeriesPostEntry = { key: string; title: string; href: string; position: number; current: boolean };
export type SeriesNavigation = { series: SeriesDefinition; posts: SeriesPostEntry[]; position: number; total: number; previous?: SeriesPostEntry; next?: SeriesPostEntry };

/** Published posts of one series in one language, ordered by `seriesOrder`, then date, then key. */
export function seriesMembers<T extends SeriesSource>(posts: T[], id: string, locale: string): T[] {
  return posts
    .filter(post => !post.draft && post.series === id && post.locale === locale)
    .sort((a, b) => (a.seriesOrder ?? Infinity) - (b.seriesOrder ?? Infinity) || a.date.valueOf() - b.date.valueOf() || a.translationKey.localeCompare(b.translationKey));
}

/** Position, previous and next part for the post `current`; undefined when it is not in a (known) series or is a draft. */
export function seriesNavigation(posts: SeriesSource[], current: SeriesSource, href: (key: string) => string): SeriesNavigation | undefined {
  const series = seriesById(current.series);
  if (!series || current.draft) return undefined;
  // `position` is the 1-based place in reading order, so gaps in `seriesOrder` do not show.
  const entries = seriesMembers(posts, series.id, current.locale).map((post, index) => ({ key: post.translationKey, title: post.title, href: href(post.translationKey), position: index + 1, current: post.translationKey === current.translationKey }));
  const index = entries.findIndex(entry => entry.current);
  if (index < 0) return undefined;
  return { series, posts: entries, position: index + 1, total: entries.length, previous: entries[index - 1], next: entries[index + 1] };
}

/** Announced parts that are not published yet, in planned order. */
export function seriesUpcoming(series: SeriesDefinition, orders: (number | undefined)[]): SeriesUpcoming[] {
  return series.upcoming.filter(item => !(item.order && orders.includes(item.order))).sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity));
}

export const seriesPositionLabel = (template: string, position: number, total?: number) => template.replace('{n}', String(position)).replace('{total}', String(total ?? ''));

/**
 * Language whose posts stand for the series on a `locale` page. Until a series has a post in that language,
 * the Chinese originals are listed (with an "in Chinese" note); links keep the page language.
 */
export const seriesSourceLocale = (posts: SeriesSource[], id: string, locale: Locale): Locale =>
  locale !== 'zh' && !seriesMembers(posts, id, locale).length && seriesMembers(posts, id, 'zh').length ? 'zh' : locale;
