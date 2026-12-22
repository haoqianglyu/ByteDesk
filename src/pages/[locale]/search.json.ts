import type { APIRoute } from 'astro';
import { publishedPosts, forLocale, postUrl, shownDate, type Post } from '../../lib/content';
import { isoDate, locales, langTag, ui, type Locale } from '../../lib/i18n';
import { seriesDefinitions, seriesUrl } from '../../lib/series';
import { showcaseItems } from '../../lib/showcase';
import { plainText, type SearchItem } from '../../lib/search';
export function getStaticPaths() { return locales.map(locale => ({ params: { locale } })); }
/** Trips by the month they started, like the lists. */
const listDate = (post: Post) => isoDate(shownDate(post)).slice(0, post.data.category === 'travel' ? 7 : 10);
export const GET: APIRoute = async ({ params }) => {
 const locale = params.locale as Locale;
 const t = ui(locale);
 const items: SearchItem[] = [
  ...forLocale(await publishedPosts(), locale).map(post => { const { data, body } = post; return {
   title: data.title, href: postUrl(locale, data.translationKey), date: listDate(post), description: data.description,
   tags: [...new Set([...data.tags, ...data.stops.flatMap(stop => [stop.name, stop.city ?? stop.name])])], body: plainText(body ?? ''), ...(data.locale !== locale && { lang: langTag(data.locale) }),
  }; }),
  ...seriesDefinitions.map(series => ({ title: series.title[locale], href: seriesUrl(locale, series.id), description: series.intro[locale], tags: [series.name[locale], t.making] })),
  ...showcaseItems(locale).map(({ title, href, description, tags }) => ({ title, href, description, tags })),
 ];
 return new Response(JSON.stringify(items), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
