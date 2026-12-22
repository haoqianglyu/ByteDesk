// The finer coast for the zoomed map on the travel page; src/scripts/tripMap.ts loads it on the first zoom.
import type { APIRoute } from 'astro';
import { HEIGHT, WIDTH, landPath } from '../../lib/tripMap.mjs';
export const GET: APIRoute = () => new Response(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}"><path d="${landPath('50m')}"/></svg>`, { headers: { 'Content-Type': 'image/svg+xml' } });
