// The map on the travel page: every city of every trip on one world map, drawn while building. No map
// library or tiles reach the browser; src/scripts/tripMap.ts zooms it and then loads a finer coast from this site. Land: Natural Earth (public domain) through the world-atlas package.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { geoEqualEarth, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import { layoutDots } from './mapLayout.mjs';

/** The Pacific in the middle: East Asia on the left, America on the right, the cut in the Atlantic. Antarctica is left out. */
const CENTRE = 155, NORTH = 80, SOUTH = -56;
export const WIDTH = 1000;
const projection = geoEqualEarth().rotate([-CENTRE, 0]).fitWidth(WIDTH, { type: 'Sphere' }).precision(0);
const TOP = projection([CENTRE, NORTH])[1];
export const HEIGHT = Math.round(projection([CENTRE, SOUTH])[1] - TOP);
projection.translate([projection.translate()[0], projection.translate()[1] - TOP]);

/** Position on the map as fractions of its width and height. */
export function position(lon, lat) {
  const [x, y] = projection([lon, lat]);
  return [x / WIDTH, y / HEIGHT];
}

/** Land in a WIDTH × HEIGHT box: 110m for the whole world, 50m for a map that is zoomed in. @type {Map<string, string>} */
const drawn = new Map();
export function landPath(/** @type {'110m' | '50m'} */ detail = '110m') {
  const ready = drawn.get(detail);
  if (ready) return ready;
  // Units per map unit, and the shortest step worth keeping: about a pixel at the largest size it is shown.
  const [unit, step] = detail === '110m' ? [10, 0] : [100, 15];
  const atlas = JSON.parse(readFileSync(resolve(`node_modules/world-atlas/land-${detail}.json`), 'utf8'));
  const world = feature(atlas, atlas.objects.land);
  const polygons = world.features.flatMap(({ geometry: g }) => g.type === 'Polygon' ? [g.coordinates] : g.coordinates)
    .filter(([ring]) => ring.some(([, lat]) => lat > -60));
  const path = geoPath(projection).digits(2)({ type: 'MultiPolygon', coordinates: polygons }) ?? '';
  // Steps from point to point instead of positions: a third shorter. Counted in whole units, so nothing adds up to an error.
  const short = n => String(n / unit).replace(/^(-?)0\./, '$1.');
  const land = path.split('M').slice(1).map(ring => {
    const points = [];
    for (const point of ring.replace('Z', '').split('L')) {
      const [x, y] = point.split(',').map(n => Math.round(Number(n) * unit)), last = points.at(-1);
      if (!last || Math.hypot(x - last[0], y - last[1]) > step) points.push([x, y]);
    }
    if (points.length < 3) return '';
    return points.map(([x, y], i) => i ? `${short(x - points[i - 1][0])},${short(y - points[i - 1][1])}` : `M${short(x)},${short(y)}l`).join(' ').replaceAll(' -', '-').replaceAll(',-', '-').replace('l ', 'l') + 'z';
  }).join('');
  drawn.set(detail, land);
  return land;
}

/** @typedef {{ name: string, city?: string, lat: number, lon: number }} Stop */
/** @typedef {{ key: string, stops: Stop[] }} Trip */

/** Cities of all trips. A stop without `city` counts as its own city; a city sits in the middle of its stops.
 * @param {Trip[]} trips */
export function tripCities(trips) {
  const cities = new Map();
  for (const trip of trips) for (const stop of trip.stops) {
    const name = stop.city ?? stop.name;
    const city = cities.get(name) ?? { name, trips: new Set(), stops: [] };
    city.trips.add(trip.key); city.stops.push(stop); cities.set(name, city);
  }
  const mean = (list, pick) => list.reduce((sum, item) => sum + pick(item), 0) / list.length;
  // Counted from the first stop, so stops on both sides of the date line average to a place near it.
  const middle = lons => { const turn = lon => ((lon + 540) % 360) - 180; return turn(lons[0] + mean(lons, lon => turn(lon - lons[0]))); };
  return [...cities.values()].map(({ name, trips: keys, stops }) => ({ name, trips: [...keys], lat: mean(stops, s => s.lat), lon: middle(stops.map(s => s.lon)) }));
}

/** Cities with their place on the map, as the layout and the page's script need them. @param {Trip[]} trips */
export const mapCities = trips => tripCities(trips).map(({ name, trips: keys, lat, lon }) => {
  const [x, y] = position(lon, lat).map(n => Math.round(n * 1e5) / 1e5);
  return { name, trips: keys, x, y };
});

/** @param {Trip[]} trips @param {number} width @param {import('./mapLayout.mjs').LayoutOptions} [options] */
export const mapDots = (trips, width, options) => layoutDots(mapCities(trips), width, width * HEIGHT / WIDTH, options);
