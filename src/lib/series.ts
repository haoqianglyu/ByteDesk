// Series (专题) definitions and navigation. A series belongs to one article category; posts join it with
// `series` and `seriesOrder` frontmatter.
// Kept free of Astro imports so tests can load it directly with Node.
import type { Category, Locale } from './i18n';

type Text = Record<Locale, string>;
/** A planned post not yet published. With `order`, it disappears once a post with that `seriesOrder` is published. */
export type SeriesPlaceholder = { title: Text; order?: number };
export type SeriesDefinition = {
  id: string; category: Category;
  title: Text; shortTitle: Text; intro: Text;
  /** Optional extra line shown after the intro on the series page only. */
  note?: Text;
  /** R2 object key and its pixel size (used for width/height so the layout does not jump). */
  cover: string; coverAlt: Text; coverWidth: number; coverHeight: number;
  progress: { stage: Text; goal: Text };
  placeholders: SeriesPlaceholder[];
};

export const seriesDefinitions: SeriesDefinition[] = [
  {
    id: 'xiaobu', category: 'make',
    title: { zh: '小布同学造机日记', en: 'Xiaobu Build Diary' },
    shortTitle: { zh: '小布同学', en: 'Xiaobu' },
    intro: {
      zh: '从一个坏掉的二手玩具开始，自学做一台 30 厘米的履带机器人。对的错的都记下来。',
      en: 'It started with a broken second-hand toy. Now I am teaching myself to build a 30 cm tracked robot, and writing down what goes right and what goes wrong.',
    },
    note: { zh: '名字来自我家金毛吕布，小名布布。', en: 'Named after our golden retriever, Lü Bu — Bubu for short.' },
    cover: 'make/2026/xiaobu/series-cover.jpg', coverWidth: 1800, coverHeight: 862,
    coverAlt: { zh: '左边是金毛布布，右边是小布同学的渲染图', en: 'Bubu the golden retriever on the left, and a render of Xiaobu the robot on the right' },
    progress: {
      stage: { zh: '阶段 1：公差试片、履带小样、一只手臂', en: 'Stage 1: tolerance test prints, a track prototype, one arm' },
      goal: { zh: 'v1 验收 2027-03-28', en: 'v1 sign-off: 2027-03-28' },
    },
    placeholders: [
      { order: 2, title: { zh: '先量实物、打试片，再打正式件', en: 'Measure, print test pieces, then the real parts' } },
      { order: 3, title: { zh: '履带转起来，右手臂也动了', en: 'The tracks turn and the right arm moves' } },
      { title: { zh: '一只手把糖放进杯子', en: 'One hand drops a sweet into a cup' } },
      { title: { zh: '阶段 2：电源上桌、树莓派上线', en: 'Stage 2: power on the bench, Raspberry Pi online' } },
    ],
  },
];

export const seriesIds = seriesDefinitions.map(s => s.id) as [string, ...string[]];
export const seriesById = (id: string | undefined): SeriesDefinition | undefined => seriesDefinitions.find(s => s.id === id);
export const seriesUrl = (locale: Locale, id: string) => `/${locale}/series/${id}/`;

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
export function seriesUpcoming(series: SeriesDefinition, orders: (number | undefined)[]): SeriesPlaceholder[] {
  return series.placeholders.filter(item => !(item.order && orders.includes(item.order))).sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity));
}

export const seriesPositionLabel = (template: string, position: number, total?: number) => template.replace('{n}', String(position)).replace('{total}', String(total ?? ''));

/**
 * Language whose posts stand for the series on a `locale` page. Until a series has a post in that language,
 * the Chinese originals are listed (with an "in Chinese" note); links keep the page language.
 */
export const seriesSourceLocale = (posts: SeriesSource[], id: string, locale: Locale): Locale =>
  locale !== 'zh' && !seriesMembers(posts, id, locale).length && seriesMembers(posts, id, 'zh').length ? 'zh' : locale;
