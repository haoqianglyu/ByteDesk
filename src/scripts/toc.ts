// Article contents: marks the section being read. Without this script the list is plain links.
import { currentSection, follow } from '../lib/toc';

const nav = document.querySelector<HTMLElement>('.toc nav');
const items = [...(nav?.querySelectorAll<HTMLAnchorElement>('a') ?? [])].flatMap(link => {
 const heading = document.getElementById(decodeURIComponent(link.hash.slice(1)));
 return heading ? [{ link, heading }] : [];
});
if (nav && items.length) {
 const top = (element: HTMLElement) => element.getBoundingClientRect().top;
 let current = -1, frame = 0, lastY = scrollY, resized = false;
 // The section someone jumped to stays current until the page moves, even when the next heading is close behind it or
 // the page is too short to bring it to the top.
 let jumped: { index: number; top: number } | undefined;

 function update() {
  if (!nav!.offsetHeight) return; // Narrow windows have no contents list.
  const root = document.documentElement;
  if (jumped && Math.abs(top(items[jumped.index]!.heading) - jumped.top) > 2) jumped = undefined;
  const moved = resized ? 0 : scrollY - lastY;
  lastY = scrollY;
  mark(jumped?.index ?? follow(currentSection(items.map(item => top(item.heading)), scrollY, root.scrollHeight - innerHeight, innerHeight), current, moved));
  if (resized) { resized = false; reveal(); }
 }
 function mark(index: number) {
  if (index === current) return;
  items[current]?.link.removeAttribute('aria-current');
  current = index;
  const link = items[index]?.link;
  link?.setAttribute('aria-current', 'location');
  reveal();
 }
 /** A list taller than the window scrolls by itself, never the page, and shows a neighbour on either side. */
 function reveal() {
  const link = items[current]?.link;
  if (!link) { nav!.scrollTop = 0; return; }
  const start = link.getBoundingClientRect().top - nav!.getBoundingClientRect().top + nav!.scrollTop, room = 2 * link.offsetHeight;
  if (start - room < nav!.scrollTop) nav!.scrollTop = start - room;
  else if (start + link.offsetHeight + room > nav!.scrollTop + nav!.clientHeight) nav!.scrollTop = start + link.offsetHeight + room - nav!.clientHeight;
 }
 function schedule() { frame ||= requestAnimationFrame(() => { frame = 0; update(); }); }
 /** After the browser has moved to the address's `#section`. A reload keeps the old position instead; then nothing was jumped to. */
 function landed() {
  const index = items.findIndex(item => item.link.hash === location.hash);
  jumped = undefined;
  if (index >= 0) {
   const root = document.documentElement, at = top(items[index]!.heading);
   const target = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
   const atEnd = scrollY >= root.scrollHeight - innerHeight - 2 && at > target && at < innerHeight;
   if (Math.abs(at - target) <= 2 || atEnd) jumped = { index, top: at };
  }
  update();
 }

 addEventListener('scroll', schedule, { passive: true });
 addEventListener('resize', () => { resized = true; schedule(); });
 addEventListener('hashchange', () => requestAnimationFrame(landed));
 // The same link again changes no address, but does move the page.
 document.addEventListener('click', event => { if ((event.target as Element).closest('a[href^="#"]')) requestAnimationFrame(landed); });
 update();
 if (document.readyState === 'complete') landed();
 else addEventListener('load', () => requestAnimationFrame(landed));
}
