// The part of the map that is in view: `k` times enlarged, with its top left corner at (x, y), in fractions of the map.
/** @typedef {{ k: number, x: number, y: number }} View */

/** @type {View} */
export const WHOLE = { k: 1, x: 0, y: 0 };
/** The whole map is never wider than this many pixels: beyond it the 50m coastline looks coarse. */
const MAX_WIDTH = 5120;
/** @param {number} width Width of the frame in pixels. */
export const maxZoom = width => Math.max(2, MAX_WIDTH / width);

const between = (/** @type {number} */ n, /** @type {number} */ low, /** @type {number} */ high) => Math.min(high, Math.max(low, n));
/** @param {View} view @returns {View} */
export const clamp = ({ k, x, y }) => k <= 1 ? WHOLE : { k, x: between(x, 0, 1 - 1 / k), y: between(y, 0, 1 - 1 / k) };

/** Zooms to `k` and keeps the place at (px, py) of the frame where it is. @param {View} view @param {number} k @param {number} max */
export function zoomAt({ k: from, x, y }, k, max, px = .5, py = .5) {
  const to = between(k, 1, max);
  // Zooming out ends at the whole map; zooming in may start as slowly as fingers do.
  if (to < from && to < 1.02) return WHOLE;
  return clamp({ k: to, x: x + px / from - px / to, y: y + py / from - py / to });
}

/** Moves the map by a part of the frame, as a finger does. @param {View} view @param {number} dx @param {number} dy */
export const panBy = ({ k, x, y }, dx, dy) => clamp({ k, x: x - dx / k, y: y - dy / k });

/** @param {{ x: number, y: number }} place @param {View} view */
export const inView = (place, { k, x, y }) => place.x >= x && place.x <= x + 1 / k && place.y >= y && place.y <= y + 1 / k;
/** @param {View} view @param {{ x: number, y: number }} place */
export const centreOn = ({ k }, place) => clamp({ k, x: place.x - .5 / k, y: place.y - .5 / k });

/** Zooming with a button or key keeps the middle, or goes to the nearest city when none would be left in view.
 * @param {View} view @param {number} k @param {number} max @param {{ x: number, y: number }[]} places */
export function zoomToward(view, k, max, places) {
  const next = zoomAt(view, k, max);
  if (k <= view.k || !places.length || places.some(place => inView(place, next))) return next;
  const cx = view.x + .5 / view.k, cy = view.y + .5 / view.k;
  const far = (/** @type {{ x: number, y: number }} */ place) => Math.hypot(place.x - cx, (place.y - cy) * .43);
  return centreOn(next, places.reduce((best, place) => far(place) < far(best) ? place : best));
}
