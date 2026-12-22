import type { APIRoute } from 'astro';
import { publishedPosts, forLocale, postUrl } from '../../lib/content';
import { locales, isoDate, langTag, type Locale } from '../../lib/i18n';
import { seriesDefinitions, seriesUrl } from '../../lib/series';
import { showcaseItems } from '../../lib/showcase';
import { plainText, type SearchItem } from '../../lib/search';
export function getStaticPaths() { return locales.map(locale => ({ params: { locale } })); }
export const GET: APIRoute = async ({ params }) => {
 const locale = params.locale as Locale;
 const items: SearchItem[] = [
  ...forLocale(await publishedPosts(), locale).map(({ data, body }) => ({
   title: data.title, href: postUrl(locale, data.translationKey), date: isoDate(data.date), description: data.description,
   tags: [...new Set([...data.tags, ...data.stops.flatMap(stop => [stop.name, stop.city ?? stop.name])])], body: plainText(body ?? ''), ...(data.locale !== locale && { lang: langTag(data.locale) }),
  })),
  ...seriesDefinitions.map(series => ({ title: series.title[locale], href: seriesUrl(locale, series.id), description: series.intro[locale], tags: [series.shortTitle[locale]] })),
  ...showcaseItems(locale).map(({ title, href, description, tags }) => ({ title, href, description, tags })),
 ];
 return new Response(JSON.stringify(items), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
