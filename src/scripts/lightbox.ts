// Enlarged photos. Every photo on the page opens here, in page order; in a travel post, those of one place at a time.
const dialog = document.querySelector<HTMLDialogElement>('[data-lightbox]')!;
const part = <T extends HTMLElement>(name: string) => dialog.querySelector<T>(`[data-${name}]`)!;
const stage = part('stage'), count = part('count'), caption = part('caption'), original = part<HTMLAnchorElement>('original');
const previous = part<HTMLButtonElement>('prev'), next = part<HTMLButtonElement>('next');
const all = [...document.querySelectorAll<HTMLImageElement>('.photo img, .prose img')].filter(image => !image.closest('a'));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const DURATION = 220, EASE = 'cubic-bezier(.22,.61,.36,1)';
let thumbs = all, index = 0;
let image: HTMLImageElement;
let closing = false;

/** The text of an element. Links to other pages still work; what a link on this page points to is behind the photo. */
const words = (node: Node): (string | Node)[] => [...node.childNodes].flatMap(child => {
 if (child instanceof HTMLButtonElement) return []; // The copy button of a code block.
 if (!(child instanceof HTMLAnchorElement) || child.getAttribute('href')?.startsWith('#')) return child.nodeType === Node.TEXT_NODE ? child.textContent! : words(child);
 const link = document.createElement('a'); link.href = child.href; link.textContent = child.textContent;
 return link;
});
// In a travel post the words about the place come first: the page itself only shows its name and photos.
const captionOf = (thumb: HTMLImageElement) => [...(thumb.closest('.stop')?.querySelectorAll('.stop-text>*') ?? []), thumb.closest('figure')?.querySelector('figcaption')]
 .filter(part => part?.textContent?.trim()).flatMap((part, i) => [i ? '\n' : '', ...words(part!)]);
const naturalSize = (thumb: HTMLImageElement) => ({ width: thumb.naturalWidth || Number(thumb.getAttribute('width')) || 3, height: thumb.naturalHeight || Number(thumb.getAttribute('height')) || 2 });

/** Largest size that shows the whole photo inside the stage. */
function fit() {
 const box = stage.getBoundingClientRect(), { width, height } = naturalSize(thumbs[index]!);
 const scale = Math.min(box.width / width, box.height / height);
 image.style.width = `${width * scale}px`; image.style.height = `${height * scale}px`;
}
function show(i: number) {
 index = i;
 const thumb = thumbs[index]!;
 image = new Image();
 image.src = thumb.currentSrc || thumb.src; image.alt = thumb.alt; image.draggable = false;
 stage.replaceChildren(image);
 caption.replaceChildren(...captionOf(thumb));
 count.textContent = `${index + 1} / ${thumbs.length}`;
 original.href = image.src;
 previous.disabled = index === 0; next.disabled = index === thumbs.length - 1;
 previous.hidden = next.hidden = count.hidden = thumbs.length < 2;
 fit();
 for (const near of [thumbs[index + 1], thumbs[index - 1]]) if (near) near.loading = 'eager';
}
/** Transform that places the enlarged photo over its thumbnail. */
function fromThumb() {
 const from = thumbs[index]!.getBoundingClientRect(), to = image.getBoundingClientRect();
 if (reduced.matches || !from.width || from.bottom < 0 || from.top > innerHeight) return undefined;
 return `translate(${from.left + from.width / 2 - to.left - to.width / 2}px,${from.top + from.height / 2 - to.top - to.height / 2}px) scale(${from.width / to.width})`;
}
function open(thumb: HTMLImageElement, keyboard = false) {
 if (dialog.open) return;
 const place = thumb.closest('.stop');
 thumbs = all.filter(other => other.closest('.stop') === place);
 const i = thumbs.indexOf(thumb);
 // The browser gives the first button the focus and its ring; after a click or tap nobody asked for one.
 dialog.showModal(); if (!keyboard) dialog.focus();
 document.documentElement.classList.add('locked');
 show(i);
 image.animate([{ transform: fromThumb() ?? 'none', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: DURATION, easing: EASE });
}
async function close() {
 if (closing || !dialog.open) return;
 closing = true;
 const start = getComputedStyle(image).transform;
 image.style.transform = '';
 const end = fromThumb();
 dialog.classList.add('closing');
 await image.animate([{ transform: start, opacity: 1 }, { transform: end ?? start, opacity: 0 }], { duration: DURATION, easing: EASE, fill: 'forwards' }).finished.catch(() => {});
 dialog.close();
}
function step(by: number) {
 const target = index + by;
 if (target < 0 || target >= thumbs.length) return false;
 show(target);
 image.animate([{ transform: reduced.matches ? 'none' : `translateX(${by * 48}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: DURATION, easing: EASE });
 // A button that just became disabled drops focus; keep it on its neighbour.
 if (document.activeElement === document.body || (document.activeElement as HTMLButtonElement).disabled) (by > 0 ? previous : next).focus();
 return true;
}

for (const thumb of all) {
 thumb.tabIndex = 0; thumb.setAttribute('role', 'button'); thumb.setAttribute('aria-haspopup', 'dialog');
 thumb.setAttribute('aria-label', `${thumb.alt} · ${dialog.getAttribute('aria-label')}`);
 // Moving the focus would hide the words of a place that were shown for a link in them, and move the photo away from the click.
 thumb.addEventListener('mousedown', event => event.preventDefault());
 thumb.addEventListener('click', () => open(thumb));
 thumb.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(thumb, true); } });
}
dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
dialog.addEventListener('close', () => {
 closing = false; dialog.classList.remove('closing'); document.documentElement.classList.remove('locked');
 // Focus returns to the photo last shown.
 thumbs[index]!.focus({ preventScroll: true }); thumbs[index]!.scrollIntoView({ block: 'nearest' });
 stage.replaceChildren();
});
dialog.addEventListener('keydown', event => {
 if (event.key === 'ArrowLeft') { event.preventDefault(); step(-1); }
 if (event.key === 'ArrowRight') { event.preventDefault(); step(1); }
});
part('close').addEventListener('click', close);
previous.addEventListener('click', () => step(-1));
next.addEventListener('click', () => step(1));
window.addEventListener('resize', () => { if (dialog.open) fit(); });

// Touch: the photo follows the finger. Sideways changes the photo, down closes; anything short springs back.
let pointer: number | undefined, startX = 0, startY = 0, startTime = 0, axis: 'x' | 'y' | undefined, moved = false;
const zoomed = () => (visualViewport?.scale ?? 1) > 1.01;
visualViewport?.addEventListener('resize', () => stage.classList.toggle('zoomed', zoomed()));
stage.addEventListener('pointerdown', event => {
 if (!event.isPrimary) { release(); return; } // A second finger means pinch zoom.
 moved = false;
 if (event.pointerType === 'mouse' || zoomed()) return;
 pointer = event.pointerId; startX = event.clientX; startY = event.clientY; startTime = event.timeStamp; axis = undefined;
});
stage.addEventListener('pointermove', event => {
 if (event.pointerId !== pointer) return;
 const x = event.clientX - startX, y = event.clientY - startY;
 if (!axis) {
  if (Math.hypot(x, y) < 8) return;
  axis = Math.abs(x) > Math.abs(y) ? 'x' : 'y'; moved = true; stage.setPointerCapture(event.pointerId);
 }
 const edge = axis === 'x' && !thumbs[index - Math.sign(x)];
 image.style.transform = axis === 'x' ? `translateX(${edge ? x / 3 : x}px)` : `translateY(${Math.max(0, y)}px) scale(${1 - Math.min(.2, Math.max(0, y) / 1600)})`;
});
function release(event?: PointerEvent) {
 if (pointer === undefined || (event && event.pointerId !== pointer)) return;
 pointer = undefined;
 if (!axis) return;
 const distance = event?.type === 'pointerup' ? (axis === 'x' ? event.clientX - startX : event.clientY - startY) : 0;
 const speed = event ? distance / Math.max(1, event.timeStamp - startTime) : 0;
 const far = Math.abs(distance) > 80 || (Math.abs(speed) > .45 && Math.abs(distance) > 24);
 if (axis === 'y' && distance > 0 && far) { close(); return; }
 if (axis === 'x' && far && step(-Math.sign(distance))) return;
 const start = image.style.transform; image.style.transform = '';
 image.animate([{ transform: start }, { transform: 'none' }], { duration: reduced.matches ? 0 : DURATION, easing: EASE });
}
stage.addEventListener('pointerup', release); stage.addEventListener('pointercancel', release);
// A tap beside the photo closes; the click that ends a swipe does not.
dialog.addEventListener('click', event => {
 if (moved) { moved = false; return; }
 const target = event.target as Element;
 if (!target.closest('img,button,a,p')) close();
});
