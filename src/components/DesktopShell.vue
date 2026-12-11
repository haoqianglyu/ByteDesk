<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, nextTick, watch } from 'vue';
import { installChunkReloadHandler } from '../lib/chunkReload';
import Icon from './Icon.vue';
import BrandMark from './BrandMark.vue';
import WallpaperPicker from './WallpaperPicker.vue';
import WallpaperViewer from './WallpaperViewer.vue';
import { savedWallpaper, ambientStyle, type Wallpaper } from '../lib/wallpapers';
import { ui, sectionGroups, sectionHref, type Locale, type Section } from '../lib/i18n';
import { showcaseItems } from '../lib/showcase';
import { seriesSearchItems } from '../lib/series';
import type { PostCard } from '../lib/content';
const props = defineProps<{ locale: Locale; active?: string; alternateHref: string; posts: PostCard[]; path: string }>();
const t = computed(() => ui(props.locale));
const home = computed(() => `/${props.locale}/`);
const path = computed(() => props.path.replace(/\/?$/, '/'));
const isHome = computed(() => path.value === home.value);
const isArticle = computed(() => props.path.includes('/posts/'));
const activeSection = computed(() => sectionGroups.flatMap(g => g.ids as readonly Section[]).find(id => id === props.active));
const tab = computed(() => isHome.value ? 'home' : props.active === 'about' ? 'about' : sectionGroups.find(g => (g.ids as readonly string[]).includes(props.active || ''))?.label);
const tabs = computed(() => [
 { id: 'home', icon: 'home', label: t.value.home, href: home.value },
 { id: 'life', icon: 'heart', label: t.value.tabLife, href: sectionHref(props.locale, 'pets') },
 { id: 'create', icon: 'make', label: t.value.tabCreate, href: sectionHref(props.locale, 'code') },
 { id: 'about', icon: 'about', label: t.value.tabAbout, href: `/${props.locale}/about/` },
]);
// Phones switch between sibling sections with a segmented control on each section's landing page.
const segment = computed(() => activeSection.value && path.value === sectionHref(props.locale, activeSection.value) ? sectionGroups.find(g => (g.ids as readonly string[]).includes(activeSection.value!)) : undefined);
const backHref = computed(() => activeSection.value ? sectionHref(props.locale, activeSection.value) : home.value);
const works = computed(() => showcaseItems(props.locale));
const count = (section: Section) => section === 'lab' || section === 'projects' ? works.value.filter(p => p.category === section).length : props.posts.filter(p => p.category === section).length;

const theme = ref('system');
const menu = ref<'theme' | 'wallpaper' | null>(null);
const wallpaper = ref<Wallpaper>('solar');
const viewing = ref(false);
const query = ref('');
const searchDialog = ref<HTMLDialogElement>();
const searchInput = ref<HTMLInputElement>();
const sheet = ref<HTMLDialogElement>();
const sidebarElement = ref<HTMLElement>();
const util = ref<HTMLElement>();
let returnFocus: HTMLElement | null = null;

function setTheme(value: string) {
 theme.value = value;
 try { localStorage.setItem('bytedesk-theme', value); } catch {}
 const dark = value === 'dark' || (value === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
 document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}
function applyAmbient(value: Wallpaper) {
 for (const [name, color] of Object.entries(ambientStyle(value))) document.documentElement.style.setProperty(name, color);
}
function setWallpaper(value: Wallpaper) {
 wallpaper.value = value; applyAmbient(value);
 try { localStorage.setItem('bytedesk-wallpaper', value); } catch {}
}
function toggleMenu(id: 'theme' | 'wallpaper') { menu.value = menu.value === id ? null : id; }
function viewWallpaper() {
 // Return focus to whichever control opened the picker: the sidebar button or the phone's ⋯ button.
 returnFocus = document.querySelector<HTMLElement>(matchMedia('(max-width:760px)').matches ? '.m-more' : '.side-wallpaper');
 menu.value = null; sheet.value?.close(); viewing.value = true;
}
// Lock page scrolling behind the viewer (phones scroll the document itself).
watch(viewing, on => { document.documentElement.style.overflow = on ? 'hidden' : ''; });
async function closeViewer() { viewing.value = false; await nextTick(); returnFocus?.focus({ preventScroll: true }); }

const sidebarScrollKey = () => `bytedesk-sidebar-scroll-${innerWidth <= 760 ? 'mobile' : 'desktop'}`;
function saveSidebarScroll() {
 const nav = sidebarElement.value;
 if (nav) try { sessionStorage.setItem(sidebarScrollKey(), JSON.stringify([nav.scrollLeft, nav.scrollTop])); } catch {}
}
function restoreSidebarScroll() {
 try {
  const position = JSON.parse(sessionStorage.getItem(sidebarScrollKey()) || 'null');
  if (Array.isArray(position) && position.length === 2 && position.every(value => Number.isFinite(value) && value >= 0)) sidebarElement.value?.scrollTo({ left: position[0], top: position[1], behavior: 'instant' });
 } catch {}
}

const searchResults = computed(() => {
 const term = query.value.trim().toLocaleLowerCase();
 const stories = props.posts.map(p => ({ ...p, href: `/${props.locale}/posts/${p.slug}/` }));
 return [...stories, ...seriesSearchItems(props.locale), ...works.value].filter(p => !term || `${p.title} ${p.description} ${p.tags.join(' ')} ${t.value[p.category]}`.toLocaleLowerCase().includes(term));
});
async function openSearch(event?: Event) {
 returnFocus = (event?.currentTarget as HTMLElement) || (document.activeElement as HTMLElement);
 menu.value = null; sheet.value?.close();
 searchDialog.value?.showModal(); await nextTick(); searchInput.value?.focus();
}
function closeSearch() { searchDialog.value?.close(); query.value = ''; returnFocus?.focus({ preventScroll: true }); }
// Only taps outside the sheet's box close it; the dialog's own padding also reports target === dialog.
function backdropClose(e: MouseEvent) {
 const box = sheet.value?.getBoundingClientRect();
 if (box && e.target === sheet.value && (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)) sheet.value?.close();
}
// On article pages the sheet also offers the page's contents, series contents and sharing (handled by ArticleEnhancements).
const articleSheet = ref({ toc: false, series: false });
function openSheet() {
 menu.value = null;
 articleSheet.value = { toc: !!document.querySelector('.post-toc nav a'), series: !!document.querySelector('[data-series-nav]') };
 sheet.value?.showModal();
}
function articleAction(what: 'toc' | 'series' | 'share') { sheet.value?.close(); window.dispatchEvent(new CustomEvent('bytedesk:article', { detail: what })); }
// Each forward navigation records the page it came from in its own history entry.
let cameFrom: string | null = null;
function noteOrigin(event: Event) {
 const e = event as Event & { from?: URL; navigationType?: string };
 cameFrom = e.navigationType === 'traverse' ? null : e.from?.pathname ?? null;
}
function goBack(event: MouseEvent) {
 // Return to exactly where the visitor came from only when that was a list page in this language;
 // otherwise (entered from outside, came from another article, switched language) follow the link.
 const previous: unknown = history.state?.bytedeskPrev;
 if (typeof previous === 'string' && previous.startsWith(`/${props.locale}/`) && !previous.includes('/posts/') && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) { event.preventDefault(); history.back(); }
}
function keyboard(e: KeyboardEvent) {
 if (viewing.value) return;
 if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
 if (e.key === 'Escape' && menu.value) { menu.value = null; util.value?.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus(); }
}
function outside(e: PointerEvent) { if (menu.value && !util.value?.contains(e.target as Node)) menu.value = null; }
let media: MediaQueryList;
function systemChange() { if (theme.value === 'system') setTheme('system'); }
watch(() => props.locale, () => { try { localStorage.setItem('bytedesk-locale', props.locale); } catch {} });
function prepareNavigation() {
 saveSidebarScroll(); menu.value = null; viewing.value = false;
 sheet.value?.close(); searchDialog.value?.close(); query.value = '';
}
async function finishNavigation() {
 if (cameFrom) { try { history.replaceState({ ...history.state, bytedeskPrev: cameFrom }, ''); } catch {} cameFrom = null; } await nextTick(); restoreSidebarScroll(); }
// Phones scroll the document: once it has moved, the CSS makes the band under the floating top row solid.
function markScrolled() { scrollY > 24 ? document.documentElement.setAttribute('data-scrolled', '') : document.documentElement.removeAttribute('data-scrolled'); }
onMounted(async () => {
 markScrolled(); window.addEventListener('scroll', markScrolled, { passive: true }); document.addEventListener('astro:after-swap', markScrolled);
 installChunkReloadHandler();
 try {
  wallpaper.value = savedWallpaper(localStorage.getItem('bytedesk-wallpaper'));
  theme.value = localStorage.getItem('bytedesk-theme') || 'system';
  localStorage.setItem('bytedesk-locale', props.locale);
 } catch {}
 applyAmbient(wallpaper.value);
 media = matchMedia('(prefers-color-scheme: dark)'); media.addEventListener('change', systemChange);
 window.addEventListener('keydown', keyboard);
 window.addEventListener('pagehide', saveSidebarScroll);
 document.addEventListener('pointerdown', outside);
 document.addEventListener('astro:before-preparation', noteOrigin);
 document.addEventListener('astro:before-swap', prepareNavigation);
 document.addEventListener('astro:after-swap', finishNavigation);
 await nextTick();
 restoreSidebarScroll();
});
onUnmounted(() => { window.removeEventListener('scroll', markScrolled); document.removeEventListener('astro:after-swap', markScrolled); media?.removeEventListener('change', systemChange); window.removeEventListener('keydown', keyboard); window.removeEventListener('pagehide', saveSidebarScroll); document.removeEventListener('pointerdown', outside); document.removeEventListener('astro:before-preparation', noteOrigin); document.removeEventListener('astro:before-swap', prepareNavigation); document.removeEventListener('astro:after-swap', finishNavigation); });
const themeIcon = computed(() => theme.value === 'system' ? 'system' : theme.value === 'dark' ? 'moon' : 'sun');
const themes = ['light', 'dark', 'system'] as const;
</script>
<template>
 <div class="desktop-shell" :class="{ 'is-home': isHome, 'is-reading': !isHome, 'is-article': isArticle, 'is-viewing': viewing }" @click.capture="saveSidebarScroll">
 <a class="skip-link" :inert="viewing" href="#main-content">{{ locale === 'zh' ? '跳到正文' : 'Skip to content' }}</a>
 <div class="backdrop ambient" aria-hidden="true"></div>

 <aside class="side glass" :inert="viewing" :aria-label="t.navigation">
  <a class="side-brand" :href="home"><span class="side-logo"><BrandMark variant="tile" size="100%"/></span><span><b>{{ t.brand }}</b><small>{{ t.brandSub }}</small></span></a>
  <button class="side-search" :aria-label="t.searchTitle" @click="openSearch"><Icon name="search" :size="17"/><span>{{ t.searchShort }}</span><kbd>⌘K</kbd></button>
  <nav ref="sidebarElement" class="side-nav" :aria-label="t.categories">
   <a :href="home" :aria-current="isHome ? 'page' : undefined"><Icon name="home" :size="19"/>{{ t.home }}</a>
   <a :href="`${home}#all`"><Icon name="grid" :size="19"/>{{ t.all }}<small>{{ posts.length }}</small></a>
   <template v-for="group in sectionGroups" :key="group.label">
    <h2 class="side-label">{{ t[group.label] }}</h2>
    <a v-for="section in group.ids" :key="section" :href="sectionHref(locale, section)" :aria-current="active === section ? 'page' : undefined"><Icon :name="section" :size="19"/>{{ t[section] }}<small>{{ count(section) }}</small></a>
   </template>
   <span class="side-gap"></span>
   <a :href="`/${locale}/about/`" :aria-current="active === 'about' ? 'page' : undefined"><Icon name="about" :size="19"/>{{ t.about }}</a>
  </nav>
  <div ref="util" class="side-util">
   <button class="ibtn" :aria-label="`${t.theme}: ${t[theme as 'light']}`" :aria-expanded="menu === 'theme'" aria-haspopup="true" @click="toggleMenu('theme')"><Icon :name="themeIcon" :size="18"/></button>
   <a class="ibtn" :href="alternateHref" :aria-label="t.language" :lang="locale === 'zh' ? 'en' : 'zh-CN'">{{ t.languageShort }}</a>
   <button class="ibtn side-wallpaper" :aria-label="t.wallpaper" :aria-expanded="menu === 'wallpaper'" aria-haspopup="true" @click="toggleMenu('wallpaper')"><Icon name="image" :size="18"/></button>
   <a class="side-rss" :href="`/${locale}/rss.xml`" data-astro-reload :aria-label="t.rss"><Icon name="rss" :size="16"/>RSS</a>
   <div v-if="menu === 'theme'" class="popover" role="group" :aria-label="t.theme">
    <button v-for="mode in themes" :key="mode" :aria-pressed="theme === mode" @click="setTheme(mode); menu = null"><Icon :name="mode === 'light' ? 'sun' : mode === 'dark' ? 'moon' : 'system'" :size="17"/>{{ t[mode] }}<Icon v-if="theme === mode" name="check" :size="16"/></button>
   </div>
   <div v-else-if="menu === 'wallpaper'" class="popover">
    <WallpaperPicker :locale="locale" :wallpaper="wallpaper" @select="setWallpaper" @view="viewWallpaper"/>
   </div>
  </div>
 </aside>

 <header class="m-top" :inert="viewing">
  <a v-if="isArticle" class="m-btn glass solid" :href="backHref" :aria-label="t.back" @click="goBack"><Icon name="chevronLeft" :size="22"/></a>
  <a v-else class="m-brand glass pill solid" :href="home"><BrandMark variant="tile" :size="24"/>{{ t.brand }}</a>
  <button class="m-btn m-more glass" :aria-label="`${t.more}: ${t.settings}`" aria-haspopup="dialog" @click="openSheet"><Icon name="dots" :size="22"/></button>
 </header>

 <main id="main-content" :inert="viewing" class="window-content" tabindex="-1">
  <nav v-if="segment" class="m-seg" :aria-label="t[segment.label]"><a v-for="section in segment.ids" :key="section" :href="sectionHref(locale, section)" :aria-current="active === section ? 'page' : undefined">{{ t[section] }}</a></nav>
  <slot />
 </main>

 <nav class="tabbar" :inert="viewing" :aria-label="t.navigation">
  <div class="tabs glass pill"><a v-for="item in tabs" :key="item.id" :href="item.href" :aria-current="tab === item.id ? 'page' : undefined"><Icon :name="item.icon" :size="22"/><span>{{ item.label }}</span></a></div>
  <button class="tab-search glass" :aria-label="t.searchTitle" @click="openSearch"><Icon name="search" :size="22"/></button>
 </nav>

 <dialog ref="sheet" class="more-sheet" :aria-label="t.settings" @click="backdropClose">
  <div class="sheet-grip" aria-hidden="true"></div>
  <section v-if="isArticle" class="sheet-row sheet-article"><button v-if="articleSheet.toc" class="btn" @click="articleAction('toc')"><Icon name="list" :size="18"/>{{ t.toc }}</button><button v-if="articleSheet.series" class="btn" @click="articleAction('series')"><Icon name="book" :size="18"/>{{ t.seriesToc }}</button><button class="btn" @click="articleAction('share')"><Icon name="share" :size="18"/>{{ t.share }}</button></section>
  <section><h2>{{ t.theme }}</h2><div class="sheet-seg" role="group" :aria-label="t.theme"><button v-for="mode in themes" :key="mode" :aria-pressed="theme === mode" @click="setTheme(mode)"><Icon :name="mode === 'light' ? 'sun' : mode === 'dark' ? 'moon' : 'system'" :size="18"/>{{ t[mode] }}</button></div></section>
  <section class="sheet-row"><a class="btn" :href="alternateHref" :lang="locale === 'zh' ? 'en' : 'zh-CN'"><Icon name="globe" :size="18"/>{{ t.languageName }}</a><a class="btn" :href="`/${locale}/rss.xml`" data-astro-reload><Icon name="rss" :size="18"/>{{ t.rss }}</a></section>
  <section><h2>{{ t.wallpaper }}</h2><WallpaperPicker :locale="locale" :wallpaper="wallpaper" @select="setWallpaper" @view="viewWallpaper"/></section>
  <button class="btn sheet-done" @click="sheet?.close()">{{ t.close }}</button>
 </dialog>

 <WallpaperViewer v-if="viewing" :locale="locale" :wallpaper="wallpaper" @close="closeViewer"/>

 <dialog ref="searchDialog" class="search-dialog" @click="(e) => e.target === searchDialog && closeSearch()" @cancel="query = ''">
  <div class="search-dialog-head"><Icon name="search" :size="22"/><input ref="searchInput" v-model="query" :placeholder="t.search" :aria-label="t.searchTitle"/><button class="icon-button" @click="closeSearch" :aria-label="t.close"><kbd>Esc</kbd></button></div>
  <div class="search-dialog-body"><p class="search-help">{{ query ? `${searchResults.length} ${locale === 'en' && searchResults.length === 1 ? 'result' : t.results}` : t.searchHint }}</p><a v-for="p in searchResults" :key="p.href" :href="p.href" :data-astro-reload="p.href.startsWith('/letterfold/') || undefined" class="search-result"><span :class="['result-icon', `color-${p.category}`]"><Icon :name="p.category"/></span><span><strong>{{ p.title }}</strong><small>{{ p.description }}</small></span><Icon name="arrow" :size="18"/></a><div v-if="!searchResults.length" class="search-empty">{{ t.empty }}<small>{{ t.emptyHint }}</small></div></div>
 </dialog>
 </div>
</template>
