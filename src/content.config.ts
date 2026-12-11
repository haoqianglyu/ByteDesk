import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import { seriesIds, seriesById } from './lib/series';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(), description: z.string(),
    locale: z.enum(['zh', 'en']), translationKey: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    category: z.enum(['pets', 'daily', 'travel', 'code', 'make']),
    date: z.coerce.date(), tags: z.array(z.string()).default([]),
    cover: z.string().optional(), coverAlt: z.string().optional(),
    featured: z.boolean().default(false), draft: z.boolean().default(false),
    sample: z.boolean().default(false), minutes: z.number().default(3),
    place: z.object({ id: z.string(), name: z.string(), region: z.string(), longitude: z.number().min(-180).max(180), latitude: z.number().min(-85).max(85) }).optional(),
    // Optional series (专题, defined in src/lib/series.ts): ordered by `seriesOrder`, grouped by `seriesChapter`.
    series: z.enum(seriesIds).optional(), seriesOrder: z.number().int().positive().optional(), seriesChapter: z.string().optional(),
  }).superRefine((data, ctx) => {
    if ((data.series === undefined) !== (data.seriesOrder === undefined)) ctx.addIssue({ code: 'custom', path: ['seriesOrder'], message: '`series` and `seriesOrder` must be set together' });
    const series = seriesById(data.series);
    if (data.seriesChapter !== undefined && !series?.chapters.some(chapter => chapter.id === data.seriesChapter)) ctx.addIssue({ code: 'custom', path: ['seriesChapter'], message: `Unknown chapter "${data.seriesChapter}" for series "${data.series ?? ''}"` });
    if (series && series.category !== data.category) ctx.addIssue({ code: 'custom', path: ['category'], message: `Series "${series.id}" belongs to category "${series.category}"` });
  }),
});
export const collections = { posts };
