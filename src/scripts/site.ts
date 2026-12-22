// Runs on every page: appearance switch and the search panel. No framework.
import { search, type SearchHit, type SearchItem } from '../lib/search';
import { installChunkReloadHandler } from '../lib/chunkReload';

installChunkReloadHandler();

document.querySelector('[data-theme-toggle]')!.addEventListener('click', () => {
 const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
 // Going back to what the system uses follows the system again instead of pinning a choice.
 const system = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
 try { localStorage.setItem('bytedesk-theme', next === system ? 'system' : next); (window as Window & { bytedeskTheme?: () => void }).bytedeskTheme?.(); }
 catch { document.documentElement.dataset.theme = next; }
});

const dialog = document.querySelector<HTMLDialogElement>('[data-search]')!;
const input = dialog.querySelector('input')!;
const list = dialog.querySelector<HTMLElement>('[role=listbox]')!;
const status = dialog.querySelector<HTMLElement>('[role=status]')!;
const opener = document.querySelector<HTMLButtonElement>('[data-search-open]')!;
let items: SearchItem[] | undefined;
let loading: Promise<void> | undefined;
let returnTo: HTMLElement | null = null;
let selected = -1;

if (!/Mac|iPhone|iPad/.test(navigator.platform)) opener.querySelector('kbd')!.textContent = 'Ctrl K';

function load() {
 return loading ??= fetch(dialog.dataset.index!).then(response => {
  if (!response.ok) throw new Error(`Search index: ${response.status}`);
  return response.json();
 }).then(data => { items = data; }).catch(error => { console.error(error); loading = undefined; });
}
function select(index: number) {
 const options = [...list.children] as HTMLElement[];
 selected = options.length ? (index + options.length) % options.length : -1;
 options.forEach((option, i) => option.setAttribute('aria-selected', String(i === selected)));
 const current = options[selected];
 if (current) { input.setAttribute('aria-activedescendant', current.id); current.scrollIntoView({ block: 'nearest' }); }
 else input.removeAttribute('aria-activedescendant');
}
function row({ item, snippet }: SearchHit, index: number) {
 const link = document.createElement('a');
 link.href = item.href; link.id = `search-${index}`; link.tabIndex = -1; link.setAttribute('role', 'option');
 if (item.lang) link.lang = item.lang;
 const title = document.createElement('strong'); title.textContent = item.title;
 const time = document.createElement('time'); time.textContent = item.date ?? '';
 const text = document.createElement('span'); text.textContent = snippet;
 link.append(title, time, text);
 link.addEventListener('pointermove', () => { if (selected !== index) select(index); });
 return link;
}
function render() {
 const query = input.value.trim();
 const hits = !items ? [] : query ? search(items, query) : items.filter(item => item.date).slice(0, 5).map(item => ({ item, snippet: item.description }));
 list.replaceChildren(...hits.map(row));
 list.setAttribute('aria-label', query ? input.getAttribute('aria-label')! : dialog.dataset.recent!);
 list.scrollTop = 0;
 status.textContent = !items ? (loading ? '' : dialog.dataset.failed!) : query && !hits.length ? dialog.dataset.empty! : '';
 select(hits.length ? 0 : -1);
}
async function open() {
 if (dialog.open || document.querySelector('dialog[open]')) return;
 returnTo = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : opener;
 dialog.showModal();
 document.documentElement.classList.add('locked');
 input.focus();
 const pending = load();
 render();
 await pending;
 render();
}
dialog.addEventListener('close', () => { document.documentElement.classList.remove('locked'); input.value = ''; returnTo?.focus({ preventScroll: true }); });
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
dialog.querySelector('[data-search-close]')!.addEventListener('click', () => dialog.close());
opener.addEventListener('click', open);
input.addEventListener('input', render);
input.addEventListener('keydown', event => {
 if (event.isComposing || event.keyCode === 229) return; // An input method is choosing characters.
 if (event.key === 'ArrowDown') { event.preventDefault(); select(selected + 1); }
 else if (event.key === 'ArrowUp') { event.preventDefault(); select(selected - 1); }
 else if (event.key === 'Enter') {
  event.preventDefault();
  const link = list.children[selected] as HTMLAnchorElement | undefined;
  if (!link) return;
  if (event.metaKey || event.ctrlKey) window.open(link.href, '_blank', 'noopener'); else link.click();
 }
 // A search field would first clear its text on Esc; here Esc always closes.
 else if (event.key === 'Escape') { event.preventDefault(); dialog.close(); }
});
document.addEventListener('keydown', event => {
 if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k') { event.preventDefault(); if (dialog.open) dialog.close(); else open(); }
});
// Following a result to an anchor on this same page, or coming back from the page cache, must not leave the panel open.
list.addEventListener('click', event => { if (!(event.metaKey || event.ctrlKey || event.shiftKey)) setTimeout(() => dialog.close()); });

// Category pages accept ?tag=…, the travel page also ?city=… (more than once for cities that share a dot): only matching
// posts stay, and month marks follow what is left.
const query = new URLSearchParams(location.search);
const wanted = query.has('tag') ? [query.get('tag')!] : query.getAll('city');
const rows = document.querySelector<HTMLElement>('[data-rows]');
const tagLine = document.querySelector<HTMLElement>('[data-tag-line]');
if (wanted.some(Boolean) && rows && tagLine) {
 const field = query.has('tag') ? 'tags' : 'cities';
 let month = '';
 for (const item of [...rows.children] as HTMLElement[]) {
  item.hidden = !(JSON.parse(item.dataset[field] ?? '[]') as string[]).some(value => wanted.includes(value));
  if (item.hidden) continue;
  item.classList.toggle('month', item.dataset.month !== month);
  month = item.dataset.month!;
 }
 rows.classList.toggle('none', !month);
 tagLine.querySelector('b')!.textContent = wanted.join(' · ');
 if (field === 'cities') tagLine.querySelector('[data-tag-kind]')!.textContent = tagLine.dataset.city!;
 tagLine.querySelector<HTMLElement>('[data-tag-empty]')!.hidden = !!month;
 tagLine.hidden = false;
}

// Travel page: pointing at a dot marks its trips in the list, pointing at a trip marks its dots.
const tripMap = document.querySelector<HTMLElement>('[data-trip-map]');
if (tripMap && rows) {
 const dots = [...tripMap.querySelectorAll<HTMLElement>('[data-trips]')], trips = [...rows.querySelectorAll<HTMLElement>('[data-trip]')];
 const keys = (item: Element | null) => item instanceof HTMLElement ? (item.dataset.trips ?? item.dataset.trip ?? '').split(' ').filter(Boolean) : [];
 const mark = (from: Element | null) => {
  const on = keys(from);
  for (const item of dots) item.classList.toggle('lit', item === from || (!!from && !dots.includes(from as HTMLElement) && keys(item).some(key => on.includes(key))));
  for (const item of trips) item.classList.toggle('lit', item === from || keys(item).some(key => on.includes(key)));
 };
 for (const item of [...dots, ...trips]) {
  item.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') mark(item); });
  item.addEventListener('pointerleave', () => mark(null));
  item.addEventListener('focusin', () => mark(item));
  item.addEventListener('focusout', () => mark(null));
 }
}
