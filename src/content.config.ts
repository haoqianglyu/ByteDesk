import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { posts as postLoader } from './lib/postLoader.mjs';
import { seriesIds, seriesById } from './lib/series';

// `npm run dev:placeholder` adds the travel layout samples in tests/placeholder/. Normal builds never read them.
declare const process: { env: Record<string, string | undefined> };
const placeholders = process.env.BYTEDESK_PLACEHOLDERS === '1';
const posts = defineCollection({
  loader: postLoader(placeholders ? ['src/content/posts/**/*.md', 'tests/placeholder/**/*.md'] : 'src/content/posts/**/*.md'),
  schema: z.object({
    title: z.string(), description: z.string(),
    locale: z.enum(['zh', 'en']), translationKey: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    category: z.enum(['pets', 'daily', 'travel', 'code', 'make']),
    date: z.coerce.date(), tags: z.array(z.string()).default([]),
    cover: z.string().optional(), coverAlt: z.string().optional(),
    draft: z.boolean().default(false),
    // Sample posts are treated like drafts: they never reach a build.
    sample: z.boolean().default(false), minutes: z.number().default(3),
    // Travel: places in visiting order, drawn as the route under the title. Use the same names in the `##` headings.
    route: z.array(z.string().min(1)).default([]),
    // Optional series (专题, defined in src/lib/series.ts), ordered by `seriesOrder`.
    series: z.enum(seriesIds).optional(), seriesOrder: z.number().int().positive().optional(),
  }).superRefine((data, ctx) => {
    if ((data.series === undefined) !== (data.seriesOrder === undefined)) ctx.addIssue({ code: 'custom', path: ['seriesOrder'], message: '`series` and `seriesOrder` must be set together' });
    const series = seriesById(data.series);
    if (series && series.category !== data.category) ctx.addIssue({ code: 'custom', path: ['category'], message: `Series "${series.id}" belongs to category "${series.category}"` });
  }),
});
export const collections = { posts };
