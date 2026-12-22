<script setup lang="ts">
import mark from '../../public/brand/bytedesk-mark.svg?raw';
withDefaults(defineProps<{ size?: number }>(), { size: 24 });
</script>
<template>
 <span class="brand-mark" aria-hidden="true" :style="{ width: `${size}px`, height: `${size}px` }" v-html="mark"></span>
</template>
<style>
.brand-mark{display:inline-flex;vertical-align:middle;flex-shrink:0;line-height:0}
.brand-mark>svg{display:block;width:100%;height:100%;overflow:visible}
</style>
