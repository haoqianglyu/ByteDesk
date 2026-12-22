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
 let view: View = WHOLE, laidOut = 0;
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
  const before = document.activeElement instanceof HTMLElement && live.contains(document.activeElement) ? document.activeElement.dataset.cities : undefined;
  live.replaceChildren(...dots.map(dot => {
   const { href, label, lang, number } = dotLink(dot, data.trips, data.text), link = document.createElement('a');
   link.href = href; link.className = dot.shown ? dot.side : `${dot.side} quiet`; link.setAttribute('aria-label', label);
   if (lang) link.lang = lang;
   link.dataset.trips = dot.trips.join(' '); link.dataset.cities = JSON.stringify(dot.cities);
   link.style.cssText = `left:${dot.left * view.k * 100}%;top:${dot.top * view.k * 100}%;--dot:${dot.r / 8}rem;--hit:${dot.hit / 16}rem`;
   const point = document.createElement('b'), name = document.createElement('span');
   point.textContent = number; name.textContent = dot.name; link.append(point, name);
   return link;
  }));
  laidOut = view.k;
  // A focused dot may have come apart or joined another: stay on the one with its first city.
  if (before) focusCity((JSON.parse(before) as string[])[0]!);
  mark(lit);
 }
 const focusCity = (city: string) => [...live.children].find((link): link is HTMLElement => (JSON.parse((link as HTMLElement).dataset.cities!) as string[]).includes(city))?.focus({ preventScroll: true });

 const coarse = land.getAttribute('d')!;
 let fine: string | undefined, loading = false;
 async function loadCoast() {
  if (loading) return;
  loading = true;
  try {
   const response = await fetch('/maps/land-50m.svg');
   if (response.ok) fine = (await response.text()).match(/ d="([^"]+)"/)?.[1];
  } catch { /* The coarse coast stays. */ }
  if (fine) draw(); else loading = false;
 }

 function draw() {
  const { k, x, y } = view, on = zoomed();
  frame.classList.toggle('zoomed', on);
  live.hidden = !on;
  svg.setAttribute('viewBox', `${x * mapWidth} ${y * mapHeight} ${mapWidth / k} ${mapHeight / k}`);
  const coast = k >= 1.5 && fine || coarse;
  if (land.getAttribute('d') !== coast) land.setAttribute('d', coast);
  if (on && laidOut !== k) layOut();
  if (!on && laidOut) { live.replaceChildren(); laidOut = 0; mark(lit); }
  live.style.transform = `translate(${-x * k * 100}%,${-y * k * 100}%)`;
  if (!on && document.activeElement === reset) minus.focus({ preventScroll: true });
  reset.hidden = !on;
  minus.setAttribute('aria-disabled', String(!on));
  plus.setAttribute('aria-disabled', String(k >= max() - .001));
  if (on) void loadCoast();
 }

 let frameId = 0;
 function show(next: View) { cancelAnimationFrame(frameId); view = next; draw(); }
 function glide(to: View) {
  cancelAnimationFrame(frameId);
  if (still.matches) return show(to);
  const from = view, began = performance.now();
  const step = (now: number) => {
   const t = Math.min(1, Math.max(0, (now - began) / 220)), eased = 1 - (1 - t) ** 3;
   const k = from.k * (to.k / from.k) ** eased;
   // The middle moves in step with the scale, so the place zoomed to stays under the pointer.
   const part = to.k === from.k ? eased : (1 / from.k - 1 / k) / (1 / from.k - 1 / to.k);
   view = t === 1 ? to : { k, x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
   draw();
   if (t < 1) frameId = requestAnimationFrame(step);
  };
  frameId = requestAnimationFrame(step);
 }

 const zoomIn = () => glide(zoomToward(view, view.k * STEP, max(), data.cities)), zoomOut = () => glide(zoomAt(view, view.k / STEP, max()));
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
  else if (move && zoomed()) glide(panBy(view, move[0]!, move[1]!));
  else return;
  event.preventDefault();
 });
 // Tabbing to a dot outside the view brings it in.
 live.addEventListener('focusin', event => {
  const link = dotAt(event.target);
  if (!link?.matches(':focus-visible')) return;
  const place = { x: parseFloat(link.style.left) / 100 / laidOut, y: parseFloat(link.style.top) / 100 / laidOut };
  if (!inView(place, view)) show(centreOn(view, place));
 });

 /** Position in the frame, 0 to 1. */
 function at(x: number, y: number): [number, number] {
  const box = frame.getBoundingClientRect();
  return [(x - box.left) / box.width, (y - box.top) / box.height];
 }

 // A plain wheel scrolls the page. A trackpad pinch arrives as a wheel with ctrlKey.
 frame.addEventListener('wheel', event => {
  if (!event.ctrlKey && !event.metaKey) return;
  event.preventDefault();
  const delta = Math.max(-25, Math.min(25, event.deltaY * (event.deltaMode ? 16 : 1)));
  show(zoomAt(view, view.k * Math.exp(-delta * .01), max(), ...at(event.clientX, event.clientY)));
 }, { passive: false });
 // Safari on the Mac has its own events for the pinch. On an iPhone they come with touches, which are handled below.
 let pinchFrom = 1, touching = false;
 type Pinch = UIEvent & { scale: number; clientX: number; clientY: number };
 frame.addEventListener('gesturestart', event => { event.preventDefault(); pinchFrom = view.k; });
 frame.addEventListener('gesturechange', event => {
  event.preventDefault();
  const { scale, clientX, clientY } = event as Pinch;
  if (!touching) show(zoomAt(view, pinchFrom * scale, max(), ...at(clientX, clientY)));
 });

 // Mouse: hold and drag.
 let held: { x: number; y: number; moved: boolean } | undefined, dragged = false;
 frame.addEventListener('dragstart', event => event.preventDefault());
 frame.addEventListener('pointerdown', event => {
  dragged = false;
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
 addEventListener('pointerup', release);
 addEventListener('pointercancel', release);

 // Touch: two fingers zoom and move. One finger scrolls the page; on a zoomed map it moves the map, unless the map is
 // already at its edge in that direction. A touch the page has taken for scrolling is left to it.
 let fingers: { x: number; y: number; gap: number; count: number } | undefined, mine: boolean | undefined;
 const read = (touches: TouchList) => {
  const [a, b] = [touches[0]!, touches[1] ?? touches[0]!];
  return { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2, gap: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), count: Math.min(2, touches.length) };
 };
 frame.addEventListener('touchstart', event => {
  touching = true; fingers = read(event.targetTouches);
  if (event.targetTouches.length === 1) mine = undefined;
 }, { passive: true });
 frame.addEventListener('touchmove', event => {
  const now = read(event.targetTouches), last = fingers;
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
  touching = event.touches.length > 0;
  fingers = event.targetTouches.length ? read(event.targetTouches) : undefined;
 };
 frame.addEventListener('touchend', lift);
 frame.addEventListener('touchcancel', lift);

 // Two clicks or taps zoom in where they are. So a single one on a dot waits a moment before it opens the link.
 let first: { x: number; y: number; time: number } | undefined, opening = 0;
 frame.addEventListener('click', event => {
  if (dragged) { event.preventDefault(); dragged = false; return; }
  if (!event.detail || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; // Keyboard, or a new tab.
  const link = dotAt(event.target);
  clearTimeout(opening);
  if (first && event.timeStamp - first.time < 300 && Math.hypot(event.clientX - first.x, event.clientY - first.y) < 24) {
   event.preventDefault(); first = undefined;
   glide(zoomAt(view, view.k * STEP, max(), ...at(event.clientX, event.clientY)));
   return;
  }
  first = { x: event.clientX, y: event.clientY, time: event.timeStamp };
  if (link) { event.preventDefault(); opening = window.setTimeout(() => location.assign(link.href), 300); }
 });

 new ResizeObserver(() => { if (!zoomed()) return; laidOut = 0; show(zoomAt(view, view.k, max())); }).observe(frame);
}
