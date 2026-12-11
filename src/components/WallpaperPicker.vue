<script setup lang="ts">
import { computed } from 'vue';
import Icon from './Icon.vue';
import { wallpapers, ambientStyle, type Wallpaper } from '../lib/wallpapers';
import { ui, type Locale } from '../lib/i18n';
const props = defineProps<{ locale: Locale; wallpaper: Wallpaper }>();
const emit = defineEmits<{ (event: 'select', value: Wallpaper): void; (event: 'view'): void }>();
const t = computed(() => ui(props.locale));
</script>
<template>
 <div class="wall-picker">
  <div class="wall-options" role="radiogroup" :aria-label="t.wallpaper">
   <button v-for="item in wallpapers" :key="item.id" role="radio" :aria-checked="wallpaper === item.id" @click="emit('select', item.id)">
    <span class="wall-swatch" :style="ambientStyle(item.id)" aria-hidden="true"></span>{{ locale === 'zh' ? item.zh : item.en }}<Icon v-if="wallpaper === item.id" name="check" :size="16"/>
   </button>
  </div>
  <button class="btn primary wall-view" @click="emit('view')"><Icon name="image" :size="17"/>{{ t.viewWallpaper }}</button>
 </div>
</template>
