<script setup lang="ts">
import { onMounted, onUnmounted, ref, computed, nextTick } from 'vue';
import Icon from './Icon.vue';
import { ui, type Locale } from '../lib/i18n';
const props = defineProps<{ locale: Locale }>();
const t = computed(() => ui(props.locale));
const dialog = ref<HTMLDialogElement>();
const tocSheet = ref<HTMLDialogElement>();
const src = ref('');
const alt = ref('');
const toast = ref('');
const toastShown = ref(false);
const toc = ref<{ href: string; text: string }[]>([]);
const active = ref('');
let previousFocus: HTMLElement | null = null;
let toastTimer: ReturnType<typeof setTimeout>;
const cleanups: (() => void)[] = [];
function listen(target: EventTarget, type: string, handler: EventListener, capture = false) {
 target.addEventListener(type, handler, capture); cleanups.push(() => target.removeEventListener(type, handler, capture));
}
async function open(image: HTMLImageElement) {
 previousFocus = document.activeElement as HTMLElement;
 src.value = image.dataset.original || image.currentSrc || image.src;
 alt.value = image.alt;
 await nextTick(); dialog.value?.showModal();
}
function restoreFocus() { previousFocus?.focus(); }
function close() { dialog.value?.close(); restoreFocus(); }
// The status element stays in the DOM so screen readers announce each new message.
function notify(text: string) { toast.value = text; toastShown.value = true; clearTimeout(toastTimer); toastTimer = setTimeout(() => toastShown.value = false, 2200); }
async function share() {
 const data = { title: document.title, url: location.href };
 if (navigator.share) {
  try { await navigator.share(data); return; } catch (error) { if ((error as Error).name === 'AbortError') return; }
 }
 try { await navigator.clipboard.writeText(data.url); notify(t.value.linkCopied); } catch { notify(t.value.copyFailed); }
}
function showSeriesContents() {
 const nav = document.querySelector<HTMLElement>('[data-series-nav]');
 if (!nav) return;
 nav.querySelector('details')?.setAttribute('open', '');
 nav.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}
// Only taps outside the sheet's box close it; the dialog's own padding also reports target === dialog.
function sheetBackdrop(e: MouseEvent) {
 const box = tocSheet.value?.getBoundingClientRect();
 if (box && e.target === tocSheet.value && (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)) tocSheet.value?.close();
}
function goTo(href: string) {
 tocSheet.value?.close();
 // After the dialog has closed (and handed focus back), follow the fragment as a normal navigation so Back
 // returns to the previous position, then move focus to the chosen heading.
 requestAnimationFrame(() => {
  const target = document.getElementById(decodeURIComponent(href.slice(1)));
  if (decodeURIComponent(location.hash) === decodeURIComponent(href)) target?.scrollIntoView({ block: 'start' }); else location.hash = href;
  if (!target) return;
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
 });
}
// Scroll spy: a heading becomes current once it passes a band near the top of the reading area.
function spy() {
 const links = [...document.querySelectorAll<HTMLAnchorElement>('.post-toc nav a')];
 toc.value = links.map(link => ({ href: link.getAttribute('href')!, text: link.textContent || '' }));
 const targets = toc.value.map(item => document.getElementById(decodeURIComponent(item.href.slice(1)))).filter((el): el is HTMLElement => !!el);
 if (!targets.length) return;
 // The current section is the last heading above a line at 28% of the reading area. Wide screens scroll the
 // shell's content pane, phones the document; the root is looked up on every update so rotation/resizing across
 // the breakpoint keeps working. Scroll events are coalesced to one update per frame.
 const update = () => {
  const pane = document.querySelector<HTMLElement>('.window-content');
  const box = pane && getComputedStyle(pane).overflowY !== 'visible' ? pane.getBoundingClientRect() : { top: 0, height: innerHeight };
  const line = box.top + box.height * .28;
  const id = (targets.filter(target => target.getBoundingClientRect().top <= line).at(-1) ?? targets[0]).id;
  active.value = `#${id}`;
  for (const link of links) link.getAttribute('href') === `#${id}` ? link.setAttribute('aria-current', 'location') : link.removeAttribute('aria-current');
 };
 let frame = 0;
 const schedule = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; update(); }); };
 update();
 // Capture catches scrolling of the content pane as well as the document.
 document.addEventListener('scroll', schedule, { capture: true, passive: true });
 window.addEventListener('resize', schedule, { passive: true });
 cleanups.push(() => { cancelAnimationFrame(frame); document.removeEventListener('scroll', schedule, { capture: true }); window.removeEventListener('resize', schedule); });
}
// The series carousel: swiping (touch and pen) or the arrows only move between cards; opening a part takes a tap.
// The track follows the finger; on release it settles on the card the drag (plus a short momentum projection)
// is nearest to, with rubber-band resistance past either end. Without motion preference changes it just snaps.
function seriesCarousel(root: HTMLElement) {
 const viewport = root.querySelector<HTMLElement>('.sc-viewport')!;
 const track = root.querySelector<HTMLElement>('.sc-track')!;
 const slides = [...track.children] as HTMLElement[];
 const count = root.querySelector<HTMLElement>('[data-sc-count]');
 const prevButton = root.querySelector<HTMLButtonElement>('[data-sc-prev]');
 const nextButton = root.querySelector<HTMLButtonElement>('[data-sc-next]');
 const reduce = matchMedia('(prefers-reduced-motion: reduce)');
 let index = Math.min(Number(root.dataset.start) || 0, slides.length - 1);
 const step = () => slides.length > 1 ? slides[1]!.offsetLeft - slides[0]!.offsetLeft : viewport.clientWidth;
 // Cards narrower than the viewport (phones) are centred so both neighbours peek in.
 const base = (i: number) => -i * step() + (viewport.clientWidth - slides[0]!.offsetWidth) / 2 * (i === 0 ? 0 : i === slides.length - 1 ? 2 : 1);
 const place = (x: number, settle: boolean) => {
  track.style.transition = settle && !reduce.matches ? 'transform .45s cubic-bezier(.22,1,.36,1)' : 'none';
  track.style.transform = `translate3d(${x}px,0,0)`;
 };
 const go = (i: number, settle = true) => {
  index = Math.max(0, Math.min(slides.length - 1, i));
  place(base(index), settle);
  slides.forEach((slide, n) => { slide.inert = n !== index; });
  if (count) count.textContent = slide(index);
  if (prevButton) prevButton.disabled = index === 0;
  if (nextButton) nextButton.disabled = index === slides.length - 1;
 };
 const slide = (i: number) => slides[i]!.getAttribute('aria-label') || '';
 const rubber = (d: number, width: number) => Math.sign(d) * (1 - 1 / (Math.abs(d) * .55 / width + 1)) * width;
 let pointer: number | null = null, x0 = 0, y0 = 0, dx = 0, axis: '' | 'x' | 'y' = '', dragged = false;
 let samples: { t: number; x: number }[] = [];
 listen(viewport, 'pointerdown', e => {
  const p = e as PointerEvent;
  if (p.pointerType === 'mouse' || pointer !== null) return;
  pointer = p.pointerId; x0 = p.clientX; y0 = p.clientY; dx = 0; axis = ''; dragged = false; samples = [{ t: p.timeStamp, x: p.clientX }];
 });
 listen(viewport, 'pointermove', e => {
  const p = e as PointerEvent;
  if (p.pointerId !== pointer) return;
  const mx = p.clientX - x0, my = p.clientY - y0;
  if (!axis) {
   if (Math.hypot(mx, my) < 8) return;
   axis = Math.abs(mx) > Math.abs(my) * 1.2 ? 'x' : 'y';
   if (axis === 'x') { viewport.setPointerCapture(pointer); dragged = true; slides.forEach(s => { s.inert = false; }); }
  }
  if (axis !== 'x') return;
  const atEdge = (index === 0 && mx > 0) || (index === slides.length - 1 && mx < 0);
  dx = atEdge ? rubber(mx, viewport.clientWidth) : mx;
  place(base(index) + dx, false);
  samples.push({ t: p.timeStamp, x: p.clientX }); samples = samples.filter(s => p.timeStamp - s.t < 100);
 });
 const release = (e: Event) => {
  const p = e as PointerEvent;
  if (p.pointerId !== pointer) return;
  pointer = null;
  if (axis !== 'x') return;
  const first = samples[0], velocity = first && p.timeStamp > first.t ? (p.clientX - first.x) / (p.timeStamp - first.t) : 0;
  // Project where a flick would coast to (~180 ms), then settle on the nearest card, at most two away.
  const projected = dx + velocity * 180;
  const moved = Math.max(-2, Math.min(2, Math.round(-projected / step())));
  go(index + (Math.abs(dx) < 10 && Math.abs(velocity) < .3 ? 0 : moved || (Math.abs(velocity) > .45 ? -Math.sign(velocity) : 0)));
 };
 listen(viewport, 'pointerup', release); listen(viewport, 'pointercancel', release);
 // A drag is not a tap: swallow the click that ends it.
 listen(viewport, 'click', e => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);
 if (prevButton) listen(prevButton, 'click', () => go(index - 1));
 if (nextButton) listen(nextButton, 'click', () => go(index + 1));
 listen(window, 'resize', () => go(index, false));
 go(index, false);
}
onMounted(() => {
 document.querySelectorAll<HTMLButtonElement>('[data-lightbox]').forEach(button => listen(button, 'click', () => { const image = button.querySelector('img'); if (image) open(image); }));
 document.querySelectorAll<HTMLImageElement>('.prose img').forEach(image => {
  image.tabIndex = 0; image.setAttribute('role', 'button'); image.setAttribute('aria-label', `${image.alt} — ${t.value.imageHint}`);
  listen(image, 'click', () => open(image));
  listen(image, 'keydown', e => { const key = (e as KeyboardEvent).key; if (key === 'Enter' || key === ' ') { e.preventDefault(); open(image); } });
 });
 document.querySelectorAll<HTMLPreElement>('.prose pre').forEach(pre => {
  const code = pre.querySelector('code')?.textContent || '';
  const button = document.createElement('button'); button.className = 'copy-code'; button.type = 'button'; button.textContent = t.value.copy; button.setAttribute('aria-live', 'polite');
  let timer: ReturnType<typeof setTimeout>;
  listen(button, 'click', async () => { try { await navigator.clipboard.writeText(code); button.textContent = t.value.copied; } catch { button.textContent = t.value.copyFailed; } clearTimeout(timer); timer = setTimeout(() => button.textContent = t.value.copy, 2200); });
  pre.prepend(button);
  cleanups.push(() => { clearTimeout(timer); button.remove(); });
 });
 document.querySelectorAll('[data-share]').forEach(button => listen(button, 'click', share));
 document.querySelectorAll('[data-series-toc]').forEach(link => listen(link, 'click', e => { e.preventDefault(); showSeriesContents(); }));
 // The phone's ⋯ sheet (DesktopShell) asks for the table of contents, the series contents or sharing.
 listen(window, 'bytedesk:article', e => { const what = (e as CustomEvent<string>).detail; if (what === 'toc') tocSheet.value?.showModal(); else if (what === 'series') showSeriesContents(); else if (what === 'share') share(); });
 // Between phone and wide layouts the side contents are hidden; the toolbar button opens the same sheet.
 document.querySelectorAll('[data-toc-open]').forEach(button => listen(button, 'click', () => tocSheet.value?.showModal()));
 document.querySelectorAll<HTMLElement>('[data-series-carousel]').forEach(seriesCarousel);
 spy();
});
onUnmounted(() => { clearTimeout(toastTimer); cleanups.forEach(fn => fn()); });
</script>
<template>
 <dialog ref="dialog" class="image-dialog" @click="(e) => e.target === dialog && close()" @cancel="restoreFocus" :aria-label="t.imageHint">
  <img v-if="src" :src="src" :alt="alt"/><div class="image-dialog-bar"><span class="image-dialog-caption">{{ alt }}</span><a :href="src" target="_blank" rel="noopener noreferrer">{{ t.original }} ↗</a><button :aria-label="t.imageClose" @click="close"><Icon name="close" :size="22"/></button></div>
 </dialog>
 <dialog v-if="toc.length" ref="tocSheet" class="more-sheet toc-sheet" :aria-label="t.toc" @click="sheetBackdrop">
  <div class="sheet-grip" aria-hidden="true"></div>
  <section><h2>{{ t.toc }}</h2><nav><a v-for="item in toc" :key="item.href" :href="item.href" :aria-current="active === item.href ? 'location' : undefined" @click.prevent="goTo(item.href)">{{ item.text }}</a></nav></section>
  <button class="btn sheet-done" @click="tocSheet?.close()">{{ t.close }}</button>
 </dialog>
 <div class="post-toast glass pill sm" :class="{ shown: toastShown }" role="status">{{ toast }}</div>
</template>
