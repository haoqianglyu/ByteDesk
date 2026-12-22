import type { APIRoute } from 'astro';
import { publishedPosts, postUrl } from '../lib/content';
import { showcaseItems } from '../lib/showcase';
import { makingUrl, seriesDefinitions, seriesUrl } from '../lib/series';
import { locales, categoryIds, categoryHref } from '../lib/i18n';
export const GET: APIRoute = async ({ site }) => {
 const base = site || new URL('http://localhost:4321');
 const paths = locales.flatMap(locale => [`/${locale}/`, `/${locale}/about/`, `/${locale}/projects/`, `/${locale}/lab/`, makingUrl(locale), ...categoryIds.map(c => categoryHref(locale, c)), ...seriesDefinitions.map(series => seriesUrl(locale, series.id)), ...showcaseItems(locale).map(item => item.href)]);
 for (const p of await publishedPosts()) paths.push(postUrl(p.data.locale, p.data.translationKey));
 return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...new Set(paths)].map(p => `<url><loc>${new URL(p, base)}</loc></url>`).join('')}</urlset>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
