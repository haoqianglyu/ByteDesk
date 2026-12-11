<script setup lang="ts">
import { importFresh } from '../lib/chunkReload';
import { onMounted, onUnmounted, ref, watch } from 'vue';
import type { SolarScene } from '../lib/solarScene';
import type { AnimatedWallpaper } from '../lib/wallpapers';
// Mounted only by WallpaperViewer: three.js and the scene modules load when the visitor opens it.
const props = defineProps<{ paused: boolean; variant: AnimatedWallpaper }>();
const emit = defineEmits<{ (event: 'state', value: string): void }>();
const host = ref<HTMLElement>();
const state = ref('loading');
watch(state, value => emit('state', value));
let scene: SolarScene | undefined, cancelled = false;
const controller = new AbortController();
function sync() { scene?.setState(props.paused, false, true); }
watch(() => props.paused, sync);
onMounted(async () => {
 try {
  if (props.variant === 'campfire') {
   const { createCampfireScene } = await importFresh(() => import('../lib/campfireScene'));
   if (cancelled || !host.value) return;
   scene = await createCampfireScene(host.value, value => { state.value = value; }, controller.signal);
  } else if (props.variant !== 'solar') {
   const { createEarthScene } = await importFresh(() => import('../lib/earthScene'));
   if (cancelled || !host.value) return;
   scene = await createEarthScene(host.value, value => { state.value = value; }, controller.signal, props.variant === 'earth-night' ? 'night' : 'day');
  } else {
   const { createSolarScene } = await importFresh(() => import('../lib/solarScene'));
   if (cancelled || !host.value) return;
   scene = createSolarScene(host.value, value => { state.value = value; });
  }
  if (cancelled) { scene.dispose(); return; }
  sync();
 } catch (error) {
  if (cancelled) return;
  console.error(`Failed to load ${props.variant} wallpaper`, error);
  state.value = 'fallback';
 }
});
onUnmounted(() => { cancelled = true; controller.abort(); scene?.dispose(); });
</script>
<template>
 <div class="solar-wallpaper" :class="{ 'earth-wallpaper': variant !== 'solar' }" :data-state="state" :data-wallpaper="variant">
  <div ref="host" class="solar-canvas" :class="{ 'is-ready': state !== 'loading' && state !== 'fallback' }" aria-hidden="true"></div>
 </div>
</template>
<style>
.solar-wallpaper{position:absolute;inset:0;overflow:hidden;background:radial-gradient(ellipse at 20% 49%,#694119 0,transparent 24%),radial-gradient(ellipse at 70% 10%,#10152d,transparent 60%),#02040b}
.earth-wallpaper{background:radial-gradient(ellipse at 65% 55%,#051327,transparent 45%),#010207}
.solar-canvas{position:absolute;inset:0;opacity:0;transition:opacity 1.4s ease}
.solar-canvas.is-ready{opacity:1}
.solar-canvas canvas{display:block;width:100%;height:100%}
@media(prefers-reduced-motion:reduce){.solar-canvas{transition:none}}
</style>
