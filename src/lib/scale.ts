// Rules of the caliper scale (刻度): one tick is one post, one part of a series, or one place of a trip (timeline.mjs).

/** Above this many parts only the first, the last and the current one keep a number; the ends drop theirs when the current one would touch it on a phone. */
export const SERIES_LABEL_LIMIT = 12;
export const seriesTicks = (total: number, position: number) => Array.from({ length: total }, (_, i) => {
 const n = i + 1;
 return { n, current: n === position, labelled: total <= SERIES_LABEL_LIMIT || n === position || ((n === 1 || n === total) && Math.abs(n - position) >= Math.ceil(total / 12)) };
});

/** From this many posts on, rows are under 90px apart and titles and summaries stay on one line. */
export const DENSE_FROM = 6;
/** Marks the first entry of each month (of each year for trips) in list order: it gets the long tick and the label. */
export function monthStarts(dates: Date[], by: 'month' | 'year' = 'month'): boolean[] {
 const group = (date: Date) => date.toISOString().slice(0, by === 'year' ? 4 : 7);
 return dates.map((date, i) => i === 0 || group(date) !== group(dates[i - 1]!));
}

/** 「小布同学 03｜标题」 → the series part and the title proper. Titles without 「｜」 have no prefix. */
export function splitTitle(title: string): { prefix?: string; title: string } {
 const match = title.match(/^(.{1,24}?)\s*[｜|]\s*(.+)$/);
 return match ? { prefix: match[1], title: match[2]! } : { title };
}
