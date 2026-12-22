// Rules of the caliper scale (刻度): one tick is one post, one part of a series, or one place of a trip.

/** Above this many parts only the first, the last and the current one keep a number; the ends drop theirs when the current one would touch it on a phone. */
export const SERIES_LABEL_LIMIT = 12;
export const seriesTicks = (total: number, position: number) => Array.from({ length: total }, (_, i) => {
 const n = i + 1;
 return { n, current: n === position, labelled: total <= SERIES_LABEL_LIMIT || n === position || ((n === 1 || n === total) && Math.abs(n - position) >= Math.ceil(total / 12)) };
});

/** A route is drawn as ticks up to 6 places with short names (5 汉字 / 10 letters); otherwise it is one line of text. */
export const ROUTE_PLACE_LIMIT = 6;
export const ROUTE_NAME_LIMIT = 5;
const nameWidth = (name: string) => [...name].reduce((sum, char) => sum + (char.codePointAt(0)! > 0x2e80 ? 1 : .5), 0);
export const routeFitsScale = (places: string[]) => places.length <= ROUTE_PLACE_LIMIT && places.every(name => nameWidth(name) <= ROUTE_NAME_LIMIT);

/** Whether the labels (13px, with a small gap) also fit one cell each on a 320px phone. If not, phones get the line of text. */
export const routeFitsPhone = (places: string[]) => places.every(name => nameWidth(name) * 13 + 4 <= 280 / places.length);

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
