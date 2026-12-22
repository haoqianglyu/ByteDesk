<script setup lang="ts">
import { ref } from 'vue';
import type { Locale } from '../lib/i18n';
const props = defineProps<{ locale: Locale }>();
const blur = ref(16), opacity = ref(18), hue = ref(265);
const colors = [{ value: 265, zh: '鸢尾紫', en: 'Iris' }, { value: 195, zh: '湖水蓝', en: 'Lagoon' }, { value: 25, zh: '落日橙', en: 'Sunset' }];
function reset() { blur.value = 16; opacity.value = 18; hue.value = 265; }
</script>
<template>
 <div class="glass-playground">
  <div class="glass-stage" :style="{ '--glass-blur': `${blur}px`, '--glass-alpha': opacity / 100, '--glass-hue': hue }">
   <div class="glass-stage-grid" aria-hidden="true"></div><div class="glass-stage-orb" aria-hidden="true"></div><span class="glass-stage-caption">BYTEDESK / MATERIAL STUDY</span>
   <div class="live-glass"><span>001 — {{ locale === 'zh' ? '材质实验' : 'MATERIAL STUDY' }}</span><h2>{{ locale === 'zh' ? '让光，透进来。' : 'Let the light in.' }}</h2><p>{{ locale === 'zh' ? '同一张卡片，不同的感受。' : 'One card. A different feeling.' }}</p><div><span>◌</span><span>{{ locale === 'zh' ? '保持好奇' : 'STAY CURIOUS' }} ↗</span></div></div>
  </div>
  <form class="glass-controls" @submit.prevent>
   <div class="glass-control-title"><h2>{{ locale === 'zh' ? '试着调一调' : 'Make it your own' }}</h2><button type="button" @click="reset">{{ locale === 'zh' ? '重置' : 'Reset' }}</button></div>
   <label for="glass-blur">{{ locale === 'zh' ? '背景模糊' : 'Background blur' }}<output for="glass-blur">{{ blur }} px</output></label><input id="glass-blur" type="range" min="0" max="36" v-model.number="blur"/>
   <label for="glass-opacity">{{ locale === 'zh' ? '玻璃不透明度' : 'Glass opacity' }}<output for="glass-opacity">{{ opacity }}%</output></label><input id="glass-opacity" type="range" min="5" max="65" v-model.number="opacity"/>
   <fieldset><legend>{{ locale === 'zh' ? '光的颜色' : 'Color of the light' }}</legend><div class="glass-swatches"><button v-for="color in colors" :key="color.value" type="button" :aria-pressed="hue === color.value" @click="hue = color.value"><i :style="{ background: `hsl(${color.value} 65% 65%)` }"></i>{{ props.locale === 'zh' ? color.zh : color.en }}</button></div></fieldset>
   <p>{{ locale === 'zh' ? '用滑块或键盘方向键调整，实时观察卡片后的色彩与网格。' : 'Use the sliders or arrow keys and watch the colors and grid behind the card.' }}</p>
  </form>
 </div>
</template>
<style scoped>
.glass-playground{border:1px solid var(--line);border-radius:14px;overflow:hidden;background:var(--surface)}
.glass-stage{position:relative;isolation:isolate;min-height:310px;display:grid;place-items:center;overflow:hidden;background:hsl(var(--glass-hue) 34% 88%);color:#29253b;padding:45px 20px}
.glass-stage-grid{position:absolute;inset:0;z-index:-1;background-image:linear-gradient(#68507718 1px,transparent 1px),linear-gradient(90deg,#68507718 1px,transparent 1px);background-size:28px 28px}
.glass-stage-orb{position:absolute;width:240px;height:240px;top:0;left:48%;border-radius:50%;z-index:-1;background:radial-gradient(circle at 30% 25%,#fff6b4,hsl(var(--glass-hue) 65% 67%) 55%,hsl(var(--glass-hue) 55% 43%));box-shadow:-250px 160px 0 40px hsl(calc(var(--glass-hue) + 45) 45% 72%)}
.glass-stage-caption{position:absolute;top:16px;left:18px;font:12px monospace;letter-spacing:1px}
.live-glass{width:min(100%,330px);padding:26px;border-radius:20px;border:1px solid #ffffffa0;box-shadow:0 20px 45px #44345a18;background:rgb(255 255 255 / var(--glass-alpha));backdrop-filter:blur(var(--glass-blur))}
.live-glass>span{font:12px monospace;letter-spacing:1px}
.live-glass h2{font-size:30px;letter-spacing:-1px;line-height:1.3;margin:24px 0 8px;font-weight:550}
.live-glass p{font-size:12px}
.live-glass>div{display:flex;justify-content:space-between;align-items:center;margin-top:26px;font-size:12px;letter-spacing:1px}
.live-glass>div>span:first-child{font-size:27px}
.glass-controls{padding:22px;display:grid;grid-template-columns:1fr 1fr;gap:10px 24px}
.glass-control-title{grid-column:1/-1;display:flex;justify-content:space-between;margin-bottom:5px}
.glass-control-title h2{font-size:16px}
.glass-control-title button{font-size:12px;color:var(--accent)}
.glass-controls label{grid-column:1/-1;font-size:12px;display:flex;justify-content:space-between}
.glass-controls output{font-family:monospace;color:var(--muted)}
.glass-controls input{grid-column:1/-1;width:100%;accent-color:#9679c0;margin:0 0 12px}
.glass-controls fieldset{grid-column:1/-1;margin:0;padding:0;border:0}
.glass-controls legend{font-size:12px;margin-bottom:10px}
.glass-swatches{display:flex;gap:8px;flex-wrap:wrap}
.glass-swatches button{display:flex;align-items:center;gap:7px;font-size:12px;border:1px solid var(--line);border-radius:7px;padding:7px 10px}
.glass-swatches button[aria-pressed=true]{border-color:var(--accent);background:var(--selection)}
.glass-swatches i{width:12px;height:12px;border-radius:50%}
.glass-controls>p{grid-column:1/-1;color:var(--muted);font-size:12px;margin-top:8px}
.preview-logo{background:radial-gradient(ellipse at 45% 30%,#fff,#e2edf6);color:#8bb8da}
@container content (max-width:600px){.glass-controls{padding:18px}.live-glass h2{font-size:28px}}
</style>
