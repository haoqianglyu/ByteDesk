// The map on the travel page: zooming, dragging, and marking the trips that belong to a dot.
import { dotLink, layoutDots, type City } from '../lib/mapLayout.mjs';
import { WHOLE, centreOn, inView, maxZoom, panBy, zoomAt, zoomToward, type View } from '../lib/mapView.mjs';

const map = document.querySelector<HTMLElement>('[data-trip-map]');
if (map) start(map);

function start(map: HTMLElement) {
 const find = <T extends Element>(selector: string) => map.querySelector<T>(selector)!;
 const frame = find<HTMLElement>('[data-frame]'), live = find<HTMLElement>('[data-live]'), svg = find<SVGSVGElement>('svg'), land = find<SVGPathElement>('svg path');
 const plus = find<HTMLButtonElement>('[data-zoom-in]'), minus = find<HTMLButtonElement>('[data-zoom-out]'), reset = find<HTMLButtonElement>('[data-zoom-reset]');
 const data = JSON.parse(find('[data-map-data]').textContent!) as { cities: City[]; trips: Record<string, { title: string; href: string; lang?: string }>; text: { list: string; count: string }; cluster: string; others: number };
 const [, , mapWidth, mapHeight] = svg.getAttribute('viewBox')!.split(' ').map(Number) as [number, number, number, number];
 const phone = matchMedia('(max-width:679.98px)'), still = matchMedia('(prefers-reduced-motion:reduce)');
 const STEP = 2.5;
 let view: View = WHOLE, laidOut = 0, places: { x: number; y: number }[] = [], placing = false;
 const zoomed = () => view.k > 1;
 const max = () => maxZoom(frame.clientWidth);

 // Trips of the dot or row being pointed at.
 const rows = [...document.querySelectorAll<HTMLElement>('[data-trip]')];
 let lit: { trips: string[]; dot?: string } | undefined;
 function mark(next?: typeof lit) {
  lit = next;
  for (const dot of frame.querySelectorAll<HTMLElement>('[data-trips]')) dot.classList.toggle('lit', !!lit && (lit.dot ? dot.getAttribute('aria-label') === lit.dot : dot.dataset.trips!.split(' ').some(key => lit!.trips.includes(key))));
  for (const row of rows) row.classList.toggle('lit', !!lit?.trips.includes(row.dataset.trip!));
 }
 const dotAt = (target: EventTarget | null) => target instanceof Element ? target.closest<HTMLAnchorElement>('a[data-trips]') : null;
 const markDot = (dot: HTMLElement | null) => mark(dot ? { trips: dot.dataset.trips!.split(' '), dot: dot.getAttribute('aria-label')! } : undefined);
 frame.addEventListener('pointerover', event => { if (event.pointerType === 'mouse') markDot(dotAt(event.target)); });
 frame.addEventListener('pointerleave', () => mark());
 frame.addEventListener('focusin', event => markDot(dotAt(event.target)));
 frame.addEventListener('focusout', () => mark());
 for (const row of rows) {
  const on = () => mark({ trips: [row.dataset.trip!] });
  row.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') on(); });
  row.addEventListener('pointerleave', () => mark());
  row.addEventListener('focusin', on);
  row.addEventListener('focusout', () => mark());
 }

 /** Dots and names keep their size; which cities share a dot follows from how far apart they are now. */
 function layOut() {
  const width = (phone.matches ? 320 : 640) * view.k;
  const dots = layoutDots(data.cities, width, width * mapHeight / mapWidth, { apart: phone.matches ? 25 : 0, more: (name, n) => data.cluster.replace('{name}', name).replace('{n}', String(n - data.others)) });
  // Links are used again and never removed: a finger that rests on one would no longer be reported.
  while (live.children.length < dots.length) {
   const link = document.createElement('a');
   link.append(document.createElement('b'), document.createElement('span')); live.append(link);
  }
  places = dots.map(({ left, top }) => ({ x: left, y: top }));
  [...live.children as HTMLCollectionOf<HTMLAnchorElement>].forEach((link, i) => {
   const dot = dots[i];
   link.hidden = !dot;
   if (!dot) return;
   const { href, label, lang, number } = dotLink(dot, data.trips, data.text);
   link.href = href; link.className = dot.shown ? dot.side : `${dot.side} quiet`; link.setAttribute('aria-label', label);
   link.lang = lang ?? ''; if (!lang) link.removeAttribute('lang');
   link.dataset.trips = dot.trips.join(' '); link.dataset.cities = JSON.stringify(dot.cities);
   link.style.setProperty('--dot', `${dot.r / 8}rem`); link.style.setProperty('--hit', `${dot.hit / 16}rem`);
   link.firstElementChild!.textContent = number; link.lastElementChild!.textContent = dot.name;
  });
  laidOut = view.k;
 }
 /** Puts the dots where they are now. Those out of view wait unseen at the edge, so that focusing one does not scroll the page. */
 function place() {
  const { k, x, y } = view, edge = .1;
  places.forEach((at, i) => {
   const link = live.children[i] as HTMLElement, left = (at.x - x) * k, top = (at.y - y) * k;
   const away = left < -edge || left > 1 + edge || top < -edge || top > 1 + edge;
   link.classList.toggle('away', away);
   link.style.left = `${(away ? Math.min(1, Math.max(0, left)) : left) * 100}%`; link.style.top = `${(away ? Math.min(1, Math.max(0, top)) : top) * 100}%`;
  });
 }
 const citiesOf = (link: HTMLElement) => JSON.parse(link.dataset.cities!) as string[];
 const focusedDot = () => frame.contains(document.activeElement) ? dotAt(document.activeElement) : null;

 const coarse = land.getAttribute('d')!;
 let fine: string | undefined, loading = false, missing = false;
 async function loadCoast() {
  if (loading || missing || fine) return;
  loading = true;
  try {
   const response = await fetch('/maps/land-50m.svg');
   if (response.ok) fine = (await response.text()).match(/ d="([^"]+)"/)?.[1];
  } catch { /* The coarse coast stays. */ }
  loading = false;
  if (fine) draw(); else missing = true;
 }

 function draw() {
  const { k, x, y } = view, on = zoomed(), focused = focusedDot(), city = focused && citiesOf(focused)[0];
  frame.classList.toggle('zoomed', on);
  live.hidden = !on;
  svg.setAttribute('viewBox', `${x * mapWidth} ${y * mapHeight} ${mapWidth / k} ${mapHeight / k}`);
  const coast = k >= 1.5 && fine || coarse;
  if (land.getAttribute('d') !== coast) land.setAttribute('d', coast);
  const changed = on ? laidOut !== k : laidOut > 0;
  if (on && changed) layOut();
  if (on) place(); else laidOut = 0;
  if (changed) {
   // A focused dot may have come apart, joined another or moved between the two layers: stay on the one with its city.
   const next = city && [...frame.querySelectorAll<HTMLElement>('a[data-cities]')].find(link => link.offsetParent && citiesOf(link).includes(city));
   if (next && next !== document.activeElement) { placing = true; next.focus({ preventScroll: true }); placing = false; }
   if (next) markDot(next); else mark(lit?.dot ? undefined : lit);
  }
  if (!on && document.activeElement === reset) minus.focus({ preventScroll: true });
  reset.hidden = !on;
  minus.setAttribute('aria-disabled', String(!on));
  plus.setAttribute('aria-disabled', String(k >= max() - .001));
  // After a failure, the next zoom from the whole map tries again.
  if (on) void loadCoast(); else missing = false;
 }

 let frameId = 0, goal: View | undefined;
 function show(next: View) { cancelAnimationFrame(frameId); goal = undefined; view = next; draw(); }
 function glide(to: View) {
  cancelAnimationFrame(frameId); clearTimeout(opening);
  if (still.matches) return show(to);
  goal = to;
  const from = view, began = performance.now();
  const step = (now: number) => {
   const t = Math.min(1, Math.max(0, (now - began) / 220)), eased = 1 - (1 - t) ** 3;
   const k = from.k * (to.k / from.k) ** eased;
   // The middle moves in step with the scale, so the place zoomed to stays under the pointer.
   const part = to.k === from.k ? eased : (1 / from.k - 1 / k) / (1 / from.k - 1 / to.k);
   view = t === 1 ? to : { k, x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
   draw();
   if (t < 1) frameId = requestAnimationFrame(step); else goal = undefined;
  };
  frameId = requestAnimationFrame(step);
 }

 // Counted from where a running animation ends, so quick presses add up. A focused dot stays in view.
 function zoomIn() {
  const from = goal ?? view, focused = focusedDot(), city = focused && citiesOf(focused)[0];
  glide(zoomToward(from, from.k * STEP, max(), city ? data.cities.filter(({ name }) => name === city) : data.cities));
 }
 const zoomOut = () => { const from = goal ?? view; glide(zoomAt(from, from.k / STEP, max())); };
 plus.addEventListener('click', zoomIn);
 minus.addEventListener('click', zoomOut);
 reset.addEventListener('click', () => glide(WHOLE));
 find<HTMLElement>('[data-zoom]').hidden = false;
 map.addEventListener('keydown', event => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const move = { ArrowLeft: [.25, 0], ArrowRight: [-.25, 0], ArrowUp: [0, .25], ArrowDown: [0, -.25] }[event.key];
  if (event.key === '+' || event.key === '=') zoomIn();
  else if (event.key === '-') zoomOut();
  else if (event.key === '0') glide(WHOLE);
  else if (move && zoomed()) glide(panBy(goal ?? view, move[0]!, move[1]!));
  else return;
  event.preventDefault();
 });
 // Tabbing to a dot outside the view brings it in.
 live.addEventListener('focusin', event => {
  const link = dotAt(event.target), at = link && places[[...live.children].indexOf(link)];
  if (placing || !at || !link.matches(':focus-visible')) return;
  if (!inView(at, view)) show(centreOn(view, at));
 });
 // Older browsers without overflow: clip may still scroll inside the frame.
 frame.addEventListener('scroll', () => { frame.scrollLeft = frame.scrollTop = 0; });

 /** Position in the frame, 0 to 1. */
 function at(x: number, y: number): [number, number] {
  const box = frame.getBoundingClientRect();
  return [(x - box.left) / box.width, (y - box.top) / box.height];
 }

 // A plain wheel scrolls the page. A trackpad pinch arrives as a wheel with ctrlKey.
 frame.addEventListener('wheel', event => {
  if (!event.ctrlKey && !event.metaKey) return;
  event.preventDefault(); clearTimeout(opening);
  const delta = Math.max(-25, Math.min(25, event.deltaY * (event.deltaMode ? 16 : 1)));
  show(zoomAt(view, view.k * Math.exp(-delta * .01), max(), ...at(event.clientX, event.clientY)));
 }, { passive: false });
 // Safari on the Mac has its own events for the pinch. On an iPhone they come with touches, which are handled below.
 let pinchFrom = 1, opening = 0;
 const touching = new Set<number>();
 type Pinch = UIEvent & { scale: number; clientX: number; clientY: number };
 frame.addEventListener('gesturestart', event => { event.preventDefault(); clearTimeout(opening); pinchFrom = view.k; });
 frame.addEventListener('gesturechange', event => {
  event.preventDefault();
  const { scale, clientX, clientY } = event as Pinch;
  if (!touching.size) show(zoomAt(view, pinchFrom * scale, max(), ...at(clientX, clientY)));
 });

 // Mouse: hold and drag.
 let held: { x: number; y: number; moved: boolean } | undefined, dragged = false, pressed: string | undefined;
 frame.addEventListener('dragstart', event => event.preventDefault());
 frame.addEventListener('pointerdown', event => {
  dragged = false; clearTimeout(opening);
  // Links are used again while the map zooms: what was pressed is what opens.
  pressed = dotAt(event.target)?.href;
  if (event.pointerType !== 'touch' && event.button === 0 && zoomed()) held = { x: event.clientX, y: event.clientY, moved: false };
 });
 addEventListener('pointermove', event => {
  if (!held || event.pointerType === 'touch') return;
  if (!event.buttons) { release(); return; }
  if (!held.moved && Math.hypot(event.clientX - held.x, event.clientY - held.y) < 4) return;
  held.moved = dragged = true;
  frame.classList.add('held');
  show(panBy(view, (event.clientX - held.x) / frame.clientWidth, (event.clientY - held.y) / frame.clientHeight));
  held.x = event.clientX; held.y = event.clientY;
 });
 const release = () => { held = undefined; frame.classList.remove('held'); };
 // The click that follows a drag comes right after; one that ends outside the map brings none.
 addEventListener('pointerup', () => { release(); setTimeout(() => { dragged = false; }); });
 addEventListener('pointercancel', release);

 // Touch: two fingers zoom and move. One finger scrolls the page; on a zoomed map it moves the map, unless the map is
 // already at its edge in that direction. A touch the page has taken for scrolling is left to it.
 let fingers: { x: number; y: number; gap: number; count: number } | undefined, mine: boolean | undefined;
 // Fingers may be on different dots, so all that began in the frame are counted, not only those on one element.
 const read = (event: TouchEvent) => {
  const touches = [...event.touches].filter(touch => touching.has(touch.identifier)), a = touches[0]!, b = touches[1] ?? a;
  return { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2, gap: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), count: Math.min(2, touches.length) };
 };
 frame.addEventListener('touchstart', event => {
  clearTimeout(opening);
  for (const id of touching) if (![...event.touches].some(touch => touch.identifier === id)) touching.delete(id);
  for (const touch of event.changedTouches) touching.add(touch.identifier);
  fingers = read(event);
  if (touching.size === 1) mine = undefined;
 }, { passive: true });
 frame.addEventListener('touchmove', event => {
  if (![...event.touches].some(touch => touching.has(touch.identifier))) return;
  const now = read(event), last = fingers;
  if (!last || now.count !== last.count) { fingers = now; return; }
  const dx = now.x - last.x, dy = now.y - last.y;
  if (now.count === 1) {
   if (!zoomed() || mine === false) return;
   if (mine === undefined) {
    if (!dx && !dy) return;
    const next = panBy(view, dx, dy);
    mine = event.cancelable && (Math.abs(dx) > Math.abs(dy) ? Math.abs(next.x - view.x) : Math.abs(next.y - view.y)) > 1e-6;
    if (!mine) return;
   }
  } else mine = true;
  if (event.cancelable) event.preventDefault();
  let next = view;
  if (now.count === 2 && last.gap > 0) next = zoomAt(next, next.k * now.gap / last.gap, max(), ...at(last.x, last.y));
  show(panBy(next, dx / frame.clientWidth, dy / frame.clientHeight));
  fingers = now;
 }, { passive: false });
 const lift = (event: TouchEvent) => {
  // Two fingers lifted together are reported one element at a time, but neither is among the touches any more.
  for (const id of touching) if (![...event.touches].some(touch => touch.identifier === id)) touching.delete(id);
  fingers = touching.size ? read(event) : undefined;
  if (!touching.size && view.k < 1.02) show(WHOLE);
 };
 frame.addEventListener('touchend', lift);
 frame.addEventListener('touchcancel', lift);

 // Two clicks or taps zoom in where they are. So a single one on a dot waits before it opens the link, as long as a
 // second press may still make it a double click (half a second from press to press); any new press calls it off.
 type Press = { x: number; y: number; time: number };
 let first: Press | undefined, doubled: Press | undefined;
 const again = (press: Press | undefined, event: MouseEvent) => !!press && event.timeStamp - press.time < 500 && Math.hypot(event.clientX - press.x, event.clientY - press.y) < 24;
 frame.addEventListener('click', event => {
  if (!event.detail) return; // Keyboard.
  if (dragged) { event.preventDefault(); return; }
  const link = dotAt(event.target);
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) { // A new tab, unless the link changed under the press.
   if (link && link.href !== pressed) event.preventDefault();
   return;
  }
  if (link) event.preventDefault();
  if (event.detail > 2 || again(doubled, event)) return; // A third click.
  const press = { x: event.clientX, y: event.clientY, time: event.timeStamp };
  if (event.detail === 2 || again(first, event)) {
   first = undefined; doubled = press;
   glide(zoomAt(view, view.k * STEP, max(), ...at(event.clientX, event.clientY)));
   return;
  }
  first = press; doubled = undefined;
  const href = pressed;
  if (link && href && event.detail === 1) opening = window.setTimeout(() => location.assign(href), 420);
 });
 addEventListener('pagehide', () => clearTimeout(opening));

 new ResizeObserver(() => { if (!zoomed()) return; laidOut = 0; show(zoomAt(view, view.k, max())); }).observe(frame);
}
