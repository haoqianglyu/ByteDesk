// Dots and names on the map of the travel page. Shared by the build (whole world) and the page's script (zoomed in).

/** @typedef {{ name: string, trips: string[], x: number, y: number }} City Position as fractions of the map. */
/** @typedef {{ apart?: number, more?: (name: string, n: number) => string }} LayoutOptions */
/** @typedef {{ left: number, top: number, r: number, hit: number, cities: string[], trips: string[], name: string, side: string, shown: boolean }} Dot */

const DOT = 5, GAP = 4, TEXT = 13, LINE = 18;
/** @param {string} text */
const textWidth = text => [...text].reduce((sum, char) => sum + (char.codePointAt(0) > 0x2e80 ? TEXT : TEXT * .6), 0);
/** Radius: a plain dot for one trip, room for a number when there are several. @param {string[]} trips */
const radius = trips => trips.length < 2 ? DOT : trips.length < 10 ? 9 : 11;

/**
 * Lays out a whole map of `width` by `height` pixels. Cities whose dots would touch, or are less than `apart` from each
 * other (room for a finger), share one; on a larger map they come apart again. A label takes the first free place to the
 * right, left, above or below; where there is none, it only shows while its dot is pointed at.
 * @param {City[]} cities
 * @param {number} width
 * @param {number} height
 * @param {LayoutOptions} [options]
 * @returns {Dot[]}
 */
export function layoutDots(cities, width, height, { apart = 0, more = (name, n) => `${name}等 ${n} 城` } = {}) {
  /** @type {any[]} */
  let dots = cities.map(city => ({ x: city.x * width, y: city.y * height, cities: [city.name], trips: city.trips, r: radius(city.trips) }));
  for (;;) {
    /** @type {{ over: number, i: number, j: number } | undefined} */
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

/**
 * Where a dot leads: to the post of its one trip, or to the list with only the trips to its cities.
 * @param {Dot} dot
 * @param {Record<string, { title: string, href: string, lang?: string }>} trips
 * @param {{ list: string, count: string }} text
 */
export function dotLink(dot, trips, text) {
  const several = dot.trips.length > 1, trip = trips[dot.trips[0]];
  return {
    lang: trip.lang, number: several ? String(dot.trips.length) : '',
    href: several ? `${text.list}?${dot.cities.map(city => `city=${encodeURIComponent(city)}`).join('&')}#trips` : trip.href,
    label: several ? text.count.replace('{name}', dot.name).replace('{n}', String(dot.trips.length)) : `${dot.name}: ${trip.title}`,
  };
}
