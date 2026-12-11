<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue';
import Icon from './Icon.vue';
import SolarWallpaper from './SolarWallpaper.vue';
import { wallpapers, type Wallpaper } from '../lib/wallpapers';
import { ui, type Locale } from '../lib/i18n';
// The opt-in 「欣赏壁纸」 mode: content fades out and the chosen scene runs full screen.
// Phones keep to the still ambient field instead of three.js.
const props = defineProps<{ locale: Locale; wallpaper: Wallpaper }>();
const emit = defineEmits<{ (event: 'close'): void }>();
const t = computed(() => ui(props.locale));
const item = computed(() => wallpapers.find(w => w.id === props.wallpaper)!);
const animated = ref(false);
const state = ref('loading');
const paused = ref(false);
const reduced = ref(false);
const exit = ref<HTMLButtonElement>();
function togglePause() {
 paused.value = !paused.value;
 try { localStorage.setItem('bytedesk-solar-paused', String(paused.value)); } catch {}
}
function key(event: KeyboardEvent) { if (event.key === 'Escape' && !document.querySelector('dialog[open]')) { event.preventDefault(); emit('close'); } }
onMounted(async () => {
 reduced.value = matchMedia('(prefers-reduced-motion: reduce)').matches;
 animated.value = props.wallpaper !== 'classic' && !matchMedia('(max-width:760px)').matches;
 try { paused.value = localStorage.getItem('bytedesk-solar-paused') === 'true'; } catch {}
 document.addEventListener('keydown', key);
 await nextTick(); exit.value?.focus();
});
onUnmounted(() => document.removeEventListener('keydown', key));
</script>
<template>
 <div class="wall-viewer" role="dialog" aria-modal="true" :aria-label="t.viewWallpaper">
  <SolarWallpaper v-if="animated && wallpaper !== 'classic'" :variant="wallpaper" :paused="paused" @state="state = $event"/>
  <div v-else-if="wallpaper === 'classic'" class="wall-still wall-classic" aria-hidden="true"><div class="wallpaper-orbit orbit-one"></div><div class="wallpaper-orbit orbit-two"></div></div>
  <div v-else class="wall-still ambient" aria-hidden="true"></div>
  <div class="wall-pill glass pill sm">
   <span class="wall-name"><b>{{ locale === 'zh' ? item.titleZh : item.titleEn }}</b><span v-if="animated && state === 'loading'" role="status">{{ t.wallpaperLoading }}</span><span v-else-if="animated && state === 'fallback'" role="status">{{ t.wallpaperFailed }}</span></span>
   <button v-if="animated && !reduced" class="ibtn" :aria-pressed="paused" :aria-label="paused ? t.playWallpaper : t.pauseWallpaper" @click="togglePause"><Icon :name="paused ? 'play' : 'pause'" :size="17"/></button>
   <button ref="exit" class="wall-exit" @click="emit('close')"><Icon name="close" :size="16"/>{{ t.exitWallpaper }}<kbd>Esc</kbd></button>
  </div>
 </div>
</template>
