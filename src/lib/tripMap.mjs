// The map on the travel page: every city of every trip on one world map, drawn while building. No map library, tiles or
// requests reach the browser. Land: Natural Earth (public domain) through the world-atlas package.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { geoEqualEarth, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';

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

let land;
/** One path for all land, in a WIDTH × HEIGHT box. */
export function landPath() {
  if (land) return land;
  const atlas = JSON.parse(readFileSync(resolve('node_modules/world-atlas/land-110m.json'), 'utf8'));
  const world = feature(atlas, atlas.objects.land);
  const polygons = world.features.flatMap(({ geometry: g }) => g.type === 'Polygon' ? [g.coordinates] : g.coordinates)
    .filter(([ring]) => ring.some(([, lat]) => lat > -60));
  const path = geoPath(projection).digits(1)({ type: 'MultiPolygon', coordinates: polygons }) ?? '';
  // Steps from point to point instead of positions: a third shorter. Counted in tenths, so nothing adds up to an error.
  return land = path.split('M').slice(1).map(ring => {
    const points = ring.replace('Z', '').split('L').map(point => point.split(',').map(n => Math.round(Number(n) * 10)));
    return points.map(([x, y], i) => i ? `${(x - points[i - 1][0]) / 10},${(y - points[i - 1][1]) / 10}` : `M${x / 10},${y / 10}l`).join(' ').replaceAll(' -', '-').replaceAll(',-', '-').replace('l ', 'l') + 'z';
  }).join('');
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

const DOT = 5, GAP = 4, TEXT = 13, LINE = 18;
const textWidth = text => [...text].reduce((sum, char) => sum + (char.codePointAt(0) > 0x2e80 ? TEXT : TEXT * .6), 0);
/** Radius: a plain dot for one trip, room for a number when there are several. */
const radius = trips => trips.length < 2 ? DOT : trips.length < 10 ? 9 : 11;

/**
 * Dots and labels for a map `width` pixels wide. Cities whose dots would touch, or are
 * less than `apart` from each other (room for a finger), share one. A label takes the first
 * free place to the right, left, above or below; where there is none, it only shows while its dot is pointed at.
 * @param {Trip[]} trips
 * @param {number} width
 * @param {{ apart?: number, more?: (name: string, n: number) => string }} [options]
 */
export function mapDots(trips, width, { apart = 0, more = (name, n) => `${name}等 ${n} 城` } = {}) {
  const height = width * HEIGHT / WIDTH;
  let dots = tripCities(trips).map(city => {
    const [x, y] = position(city.lon, city.lat);
    return { x: x * width, y: y * height, cities: [city.name], trips: city.trips, r: radius(city.trips) };
  });
  for (;;) {
    let best;
    for (let i = 0; i < dots.length; i++) for (let j = i + 1; j < dots.length; j++) {
      const dx = Math.abs(dots[i].x - dots[j].x), dy = Math.abs(dots[i].y - dots[j].y);
      const over = Math.max(dots[i].r + dots[j].r + GAP - Math.hypot(dx, dy), apart - Math.max(dx, dy));
      if (over > 0 && (!best || over > best.over)) best = { over, i, j };
    }
    if (!best) break;
    const a = dots[best.i], b = dots[best.j], n = a.cities.length, m = b.cities.length;
    const joined = { x: (a.x * n + b.x * m) / (n + m), y: (a.y * n + b.y * m) / (n + m), cities: [...a.cities, ...b.cities], trips: [...new Set([...a.trips, ...b.trips])] };
    joined.r = radius(joined.trips);
    dots = dots.map((dot, i) => i === best.i ? joined : dot).filter((_, i) => i !== best.j);
  }
  const boxes = dots.map(({ x, y, r }) => ({ x: x - r - 2, y: y - r - 2, w: 2 * r + 4, h: 2 * r + 4 }));
  const hits = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  // Places visited more often choose first.
  for (const dot of [...dots].sort((a, b) => b.trips.length - a.trips.length || b.cities.length - a.cities.length)) {
    const { x, y, r, cities } = dot, reach = r + 5;
    // All names of a shared dot when they fit, else the first one and the number of cities.
    const names = [...(cities.length <= 3 ? [cities.join(' · ')] : []), ...(cities.length > 1 ? [more(cities[0], cities.length)] : [])];
    const h = LINE;
    const spots = names.flatMap(name => { const w = textWidth(name); return [['right', x + reach, y - h / 2], ['left', x - reach - w, y - h / 2], ['above', x - w / 2, y - r - 2 - h], ['below', x - w / 2, y + r + 2]].map(([side, left, top]) => ({ name, side, x: left, y: top, w, h })); });
    const spot = spots.find(box => box.x >= 0 && box.y >= 0 && box.x + box.w <= width && box.y + h <= height && !boxes.some(other => hits(other, box)));
    dot.shown = Boolean(spot);
    dot.name = spot?.name ?? names.at(-1);
    dot.side = spot?.side ?? (x + reach + textWidth(dot.name) <= width ? 'right' : 'left');
    if (spot) boxes.push(spot);
  }
  return dots.map(dot => {
    // The touch area is a 44px square, less where a neighbour is close.
    const near = Math.min(...dots.filter(other => other !== dot).map(other => Math.max(Math.abs(other.x - dot.x), Math.abs(other.y - dot.y))));
    return { left: dot.x / width, top: dot.y / height, r: dot.r, hit: Math.round(Math.max(2 * dot.r, Math.min(44, near))), cities: dot.cities, trips: dot.trips, name: dot.name, side: dot.side, shown: dot.shown };
  });
}
