// Series (专题) definitions and navigation. A series belongs to one article category and groups posts
// into chapters; posts join a series with `series`, `seriesOrder` and optional `seriesChapter` frontmatter.
// Kept free of Astro imports so tests can load it directly with Node.
import type { Category, Locale } from './i18n';

type Text = Record<Locale, string>;
export type SeriesChapter = { id: string; title: Text };
/** An announced post that is not written yet: shown greyed out and without a link. */
/** A planned post not yet published. With `order`, it is listed among the posts by `seriesOrder` and hidden once a post with that order is published. */
export type SeriesPlaceholder = { chapter: string; title: Text; order?: number };
export type SeriesDefinition = {
  id: string; category: Category;
  title: Text; shortTitle: Text; intro: Text;
  /** Optional extra line shown after the intro on the series page only. */
  note?: Text;
  /** R2 object key and its pixel size (used for width/height so the layout does not jump). */
  cover: string; coverAlt: Text; coverWidth: number; coverHeight: number;
  progress: { stage: Text; goal: Text };
  chapters: SeriesChapter[]; placeholders: SeriesPlaceholder[];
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
    chapters: [
      { id: 'origin', title: { zh: '第一章 起因与设计', en: 'Chapter 1 · Origins and design' } },
      { id: 'plan', title: { zh: '第二章 计划与采购', en: 'Chapter 2 · Planning and parts' } },
      { id: 'print', title: { zh: '第三章 打印与公差', en: 'Chapter 3 · Printing and tolerances' } },
      { id: 'next', title: { zh: '第四章 装起来，动起来', en: 'Chapter 4 · Putting it together and making it move' } },
    ],
    placeholders: [
      { chapter: 'origin', order: 2, title: { zh: '三个半小时，我把瓦力改没了', en: 'Three and a half hours, and WALL-E was gone' } },
      { chapter: 'origin', order: 3, title: { zh: '刚画完，就被挑出 14 个毛病', en: 'Fourteen problems in a fresh model' } },
      { chapter: 'origin', order: 4, title: { zh: '大脑放哪：Mac mini 还是它肚子里', en: 'Where the brain goes: the Mac mini or inside the robot' } },
      { chapter: 'plan', order: 5, title: { zh: '我说一个月，结果排到明年三月', en: 'I said one month; the plan says next March' } },
      { chapter: 'plan', order: 6, title: { zh: '它叫小布同学', en: 'Its name is Xiaobu' } },
      { chapter: 'plan', order: 7, title: { zh: '3 小时，40 样东西，一张一张截图下单', en: 'Three hours, forty parts, one screenshot at a time' } },
      { chapter: 'print', order: 8, title: { zh: '第一盘：82 克，2 小时 53 分', en: 'The first plate: 82 g, 2 h 53 min' } },
      { chapter: 'print', order: 9, title: { zh: '卡尺到了：差 0.8 毫米，舵机就塞不进去', en: 'Calipers: 0.8 mm short and the servo will not fit' } },
      { chapter: 'print', order: 10, title: { zh: '6 V 能不能用？两家客服答案相反', en: 'Is 6 V OK? Two vendors, two answers' } },
      { chapter: 'print', order: 11, title: { zh: '一根 2 毫米的销子，插不进 2 毫米的孔', en: 'A 2 mm pin that will not go into a 2 mm hole' } },
      { chapter: 'print', order: 12, title: { zh: '一块试片，七个尺寸', en: 'One test coupon, seven sizes' } },
      { chapter: 'print', order: 13, title: { zh: '第一次用烙铁压铜螺母，和一晚上的拉丝', en: 'First heat-set inserts, and a night of stringing' } },
      { chapter: 'print', order: 14, title: { zh: '番外：错题本，我和两个 AI 各错了几回', en: 'Extra: the mistake log (me and two AIs)' } },
      { chapter: 'next', order: 15, title: { zh: '履带第一次转起来', en: 'The tracks turn for the first time' } },
      { chapter: 'next', order: 16, title: { zh: '手臂大件打出来了，背面一块拉丝', en: 'The big arm parts are printed, with one stringy patch' } },
      { chapter: 'next', order: 17, title: { zh: '四个舵机改号，小臂打了三版', en: 'Four servos renumbered, a forearm printed three times' } },
      { chapter: 'next', order: 18, title: { zh: '夹爪绕着一颗螺丝转，改成处处留余量', en: 'The gripper pivots on one screw, so every part gets clearance' } },
      { chapter: 'next', title: { zh: '一只手把糖放进杯子', en: 'One hand drops a sweet into a cup' } },
      { chapter: 'next', title: { zh: '阶段 2：电源上桌、树莓派上线', en: 'Stage 2: power on the bench, Raspberry Pi online' } },
    ],
  },
];

export const seriesIds = seriesDefinitions.map(s => s.id) as [string, ...string[]];
export const seriesById = (id: string | undefined): SeriesDefinition | undefined => seriesDefinitions.find(s => s.id === id);
export const seriesForCategory = (category: string): SeriesDefinition[] => seriesDefinitions.filter(s => s.category === category);
/** Planned length of the series: the highest numbered slot, planned or already published. Placeholders without a
 * number (a later chapter that is only sketched) are listed in the contents but not counted. */
export const seriesPlannedCount = (series: SeriesDefinition, published: (number | undefined)[] = []) =>
 Math.max(0, ...series.placeholders.map(item => item.order ?? 0), ...published.map(order => order ?? 0));
export const seriesUrl = (locale: Locale, id: string) => `/${locale}/series/${id}/`;

export type SeriesSource = { translationKey: string; locale: string; title: string; description?: string; minutes?: number; cover?: string; date: Date; draft?: boolean; series?: string; seriesOrder?: number; seriesChapter?: string };
export type SeriesPostEntry = { kind: 'post'; key: string; title: string; description?: string; minutes?: number; cover?: string; href: string; position: number; current: boolean };
/** One card of the end-of-article carousel: every planned slot in order, published or not. */
export type SeriesSlide = { number: number; title: string; description?: string; cover?: string; href?: string; current: boolean };
export type SeriesPlaceholderEntry = { kind: 'placeholder'; title: string };
export type SeriesGroup = { id: string; title?: string; entries: (SeriesPostEntry | SeriesPlaceholderEntry)[] };
export type SeriesOutline = { series: SeriesDefinition; posts: SeriesPostEntry[]; groups: SeriesGroup[] };
export type SeriesNavigation = SeriesOutline & { position: number; total: number; /** Planned length (numbered slots), never less than `total`. */ planned: number; slides: SeriesSlide[]; /** Slide the carousel opens on: the next part, else the previous one. */ startSlide: number; current: SeriesPostEntry; previous?: SeriesPostEntry; next?: SeriesPostEntry; /** When there is no published next post: the next planned (ordered) placeholder title. */ upcoming?: string };

/** Published posts of one series in one language, ordered by `seriesOrder`, then date, then key. */
export function seriesMembers<T extends SeriesSource>(posts: T[], id: string, locale: string): T[] {
  return posts
    .filter(post => !post.draft && post.series === id && post.locale === locale)
    .sort((a, b) => (a.seriesOrder ?? Infinity) - (b.seriesOrder ?? Infinity) || a.date.valueOf() - b.date.valueOf() || a.translationKey.localeCompare(b.translationKey));
}

/**
 * The full table of contents: published posts grouped by chapter, followed by the chapter's placeholders.
 * Posts without a known chapter are collected in a final untitled group. `position` is the 1-based place in
 * reading order, so gaps in `seriesOrder` do not show.
 */
export function seriesOutline(series: SeriesDefinition, posts: SeriesSource[], locale: Locale, href: (key: string) => string, currentKey?: string, memberLocale: string = locale): SeriesOutline {
  const members = seriesMembers(posts, series.id, memberLocale);
  const entries: SeriesPostEntry[] = members.map((post, index) => ({ kind: 'post', key: post.translationKey, title: post.title, description: post.description, minutes: post.minutes, cover: post.cover, href: href(post.translationKey), position: index + 1, current: post.translationKey === currentKey }));
  const chapterOf = new Map(members.map(post => [post.translationKey, post.seriesChapter]));
  const orderOf = new Map(members.map(post => [post.translationKey, post.seriesOrder]));
  const publishedOrders = new Set(members.map(post => post.seriesOrder));
  const known = new Set(series.chapters.map(chapter => chapter.id));
  const groups: SeriesGroup[] = series.chapters.map(chapter => ({
    id: chapter.id, title: chapter.title[locale],
    entries: [
      ...entries.filter(entry => chapterOf.get(entry.key) === chapter.id).map(entry => ({ entry, order: orderOf.get(entry.key) ?? Infinity })),
      ...series.placeholders.filter(item => item.chapter === chapter.id && !(item.order && publishedOrders.has(item.order)))
        .map((item, index) => ({ entry: { kind: 'placeholder' as const, title: item.title[locale] }, order: item.order ?? Infinity, index })),
    ].sort((a, b) => a.order - b.order || ('index' in a ? 1 : 0) - ('index' in b ? 1 : 0)).map(item => item.entry),
  }));
  const loose = entries.filter(entry => !known.has(chapterOf.get(entry.key) ?? ''));
  if (loose.length) groups.push({ id: 'other', entries: loose });
  return { series, posts: entries, groups };
}

/** Navigation for the post `current`; undefined when it is not in a (known) series or is a draft. */
export function seriesNavigation(posts: SeriesSource[], current: SeriesSource, locale: Locale, href: (key: string) => string): SeriesNavigation | undefined {
  const series = seriesById(current.series);
  if (!series || current.draft) return undefined;
  const outline = seriesOutline(series, posts, locale, href, current.translationKey, current.locale);
  const index = outline.posts.findIndex(entry => entry.current);
  if (index < 0) return undefined;
  const next = outline.posts[index + 1];
  const published = new Set(seriesMembers(posts, series.id, current.locale).map(post => post.seriesOrder));
  const upcoming = next || current.seriesOrder === undefined ? undefined
    : series.placeholders.filter(item => item.order !== undefined && item.order > current.seriesOrder! && !published.has(item.order))
      .sort((a, b) => a.order! - b.order!)[0]?.title[locale];
  const planned = Math.max(seriesPlannedCount(series, [...published]), outline.posts.length);
  const members = seriesMembers(posts, series.id, current.locale);
  const slides: (SeriesSlide & { order: number })[] = [
    ...outline.posts.map((entry, i) => ({ order: members[i]?.seriesOrder ?? entry.position, number: entry.position, title: entry.title, description: entry.description, cover: entry.cover, href: entry.href, current: entry.current })),
    ...series.placeholders.filter(item => item.order !== undefined && !published.has(item.order)).map(item => ({ order: item.order!, number: item.order!, title: item.title[locale], current: false })),
  ].sort((a, b) => a.order - b.order);
  const now = slides.findIndex(slide => slide.current);
  const startSlide = now + 1 < slides.length ? now + 1 : Math.max(0, now - 1);
  return { ...outline, position: index + 1, total: outline.posts.length, planned, slides: slides.map(({ order, ...slide }) => slide), startSlide, current: outline.posts[index], previous: outline.posts[index - 1], next, upcoming };
}

export const seriesPositionLabel = (template: string, position: number, total?: number) => template.replace('{n}', String(position)).replace('{total}', String(total ?? ''));

/** One progress cell per planned slot, filled where that `seriesOrder` is published; the latest part is `now`. */
export function seriesProgress(series: SeriesDefinition, orders: (number | undefined)[]) {
  const done = new Set(orders.filter((order): order is number => order !== undefined));
  const latest = Math.max(0, ...done);
  const planned = Math.max(seriesPlannedCount(series, [...done]), done.size);
  return { planned, cells: Array.from({ length: planned }, (_, i) => done.has(i + 1) ? (i + 1 === latest ? 'now' : 'on') : undefined) };
}

/**
 * Language whose posts stand for the series on a `locale` page. Until a series has a post in that language,
 * the Chinese originals are listed (with an "in Chinese" note); links keep the page language.
 */
export const seriesSourceLocale = (posts: SeriesSource[], id: string, locale: Locale): Locale =>
  locale !== 'zh' && !seriesMembers(posts, id, locale).length && seriesMembers(posts, id, 'zh').length ? 'zh' : locale;

/** Data for the series cards at the top of a category page (cover URL resolved by the caller). */
export type SeriesCard = { id: string; title: string; intro: string; stage: string; cover: string; coverAlt: string; coverWidth: number; coverHeight: number; count: number; inSource: boolean; href: string };
export function seriesCards(category: string, posts: SeriesSource[], locale: Locale, coverUrl: (key: string) => string): SeriesCard[] {
  return seriesForCategory(category).map(series => { const source = seriesSourceLocale(posts, series.id, locale); return {
    id: series.id, title: series.title[locale], intro: series.intro[locale], stage: series.progress.stage[locale],
    cover: coverUrl(series.cover), coverAlt: series.coverAlt[locale], coverWidth: series.coverWidth, coverHeight: series.coverHeight,
    count: seriesMembers(posts, series.id, source).length, inSource: source !== locale, href: seriesUrl(locale, series.id),
  }; });
}

/** Entries for the desktop search. */
export const seriesSearchItems = (locale: Locale) => seriesDefinitions.map(series => ({ slug: `series-${series.id}`, category: series.category as Category, title: series.title[locale], description: series.intro[locale], tags: [series.shortTitle[locale]], href: seriesUrl(locale, series.id) }));
