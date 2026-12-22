import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { posts as postLoader } from './lib/postLoader.mjs';
import { seriesIds, seriesById } from './lib/series';

// `npm run dev:placeholder` adds the travel layout samples in tests/placeholder/ and the trips written by tests/trips.mjs. Normal builds never read them.
declare const process: { env: Record<string, string | undefined> };
const placeholders = process.env.BYTEDESK_PLACEHOLDERS === '1';
const posts = defineCollection({
  loader: postLoader(placeholders ? ['src/content/posts/**/*.md', 'tests/placeholder/**/*.md', 'tmp/placeholder-trips/*.md'] : 'src/content/posts/**/*.md'),
  schema: z.object({
    title: z.string(), description: z.string(),
    locale: z.enum(['zh', 'en']), translationKey: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    category: z.enum(['pets', 'daily', 'travel', 'code', 'make']),
    date: z.coerce.date(), tags: z.array(z.string()).default([]),
    cover: z.string().optional(), coverAlt: z.string().optional(),
    draft: z.boolean().default(false),
    // Sample posts are treated like drafts: they never reach a build.
    sample: z.boolean().default(false), minutes: z.number().default(3),
    // Travel: places in visiting order, drawn as the route under the title; the names of `stops` when left out. Use the same names in the `##` headings.
    route: z.array(z.string().min(1)).default([]),
    // Travel: where the trip went, in visiting order. Puts the trip on the map of the travel page, sorts it there by its
    // first day, and gives each `##` heading of the same name its city and date. `trip` is the first and last day, travel included.
    stops: z.array(z.strictObject({
      name: z.string().min(1), city: z.string().min(1).optional(),
      lat: z.number().min(-60).max(80), lon: z.number().min(-180).max(180),
      date: z.coerce.date(), by: z.enum(['flight', 'train', 'car', 'bus', 'ferry']).optional(),
    })).default([]),
    trip: z.tuple([z.coerce.date(), z.coerce.date()]).optional(),
    // Optional series (专题, defined in src/lib/series.ts), ordered by `seriesOrder`.
    series: z.enum(seriesIds).optional(), seriesOrder: z.number().int().positive().optional(),
  }).superRefine((data, ctx) => {
    if ((data.series === undefined) !== (data.seriesOrder === undefined)) ctx.addIssue({ code: 'custom', path: ['seriesOrder'], message: '`series` and `seriesOrder` must be set together' });
    const series = seriesById(data.series);
    if (series && series.category !== data.category) ctx.addIssue({ code: 'custom', path: ['category'], message: `Series "${series.id}" belongs to category "${series.category}"` });
    if (data.stops.length && data.category !== 'travel') ctx.addIssue({ code: 'custom', path: ['stops'], message: '`stops` is only for travel posts' });
    const days = [data.trip?.[0], ...data.stops.map(stop => stop.date), data.trip?.[1]].filter(day => day !== undefined);
    if (days.some((day, i) => i > 0 && day < days[i - 1]!)) ctx.addIssue({ code: 'custom', path: ['stops'], message: '`stops` must be in date order and within `trip`' });
  }).transform(data => ({ ...data, route: data.route.length ? data.route : data.stops.map(stop => stop.name) })),
});
export const collections = { posts };
