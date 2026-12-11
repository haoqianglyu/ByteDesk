<script setup lang="ts">
import { importFresh } from '../lib/chunkReload';
import { onMounted, onUnmounted, ref, computed } from 'vue';
import type { WalineInstance } from '@waline/client';
import '@waline/client/waline.css';
import type { Locale } from '../lib/i18n';

const props = defineProps<{ locale: Locale; translationKey: string; serverURL: string }>();
const host = ref<HTMLElement>();
const state = ref<'loading' | 'ready' | 'error'>('loading');
const text = computed(() => props.locale === 'zh' ? {
 title: '评论',
 shared: '中英文共用',
 hint: '无需注册，填写昵称即可留言。邮箱选填，不会公开。',
 loading: '正在加载评论…',
 error: '评论暂时无法加载，请稍后重试。',
 retry: '重新加载',
 placeholder: '有什么想法，欢迎分享。',
} : {
 title: 'Comments',
 shared: 'Shared by both languages',
 hint: 'No account needed. Add your name to comment. Email is optional and stays private.',
 loading: 'Loading comments…',
 error: 'Comments could not load. Please try again.',
 retry: 'Try again',
 placeholder: 'Share a thought about this story.',
});
let instance: WalineInstance | null = null;
let disposed = false;

async function load() {
 state.value = 'loading';
 try {
  const { init } = await importFresh(() => import('@waline/client'));
  if (disposed || !host.value) return;
  instance?.destroy();
  instance = init({
   el: host.value,
   serverURL: props.serverURL,
   // Both translations use the canonical Chinese route, which also works in notification links.
   path: `/zh/posts/${props.translationKey}/`,
   lang: props.locale === 'zh' ? 'zh-CN' : 'en-US',
   locale: { placeholder: text.value.placeholder },
   meta: ['nick', 'mail'],
   requiredMeta: ['nick'],
   login: 'enable',
   dark: 'html[data-theme="dark"]',
   wordLimit: 2000,
   pageSize: 10,
   imageUploader: false,
   search: false,
   emoji: false,
   texRenderer: false,
   highlighter: false,
   pageview: false,
   comment: false,
   noRss: true,
  });
  state.value = instance ? 'ready' : 'error';
 } catch {
  if (!disposed) state.value = 'error';
 }
}

onMounted(load);
onUnmounted(() => { disposed = true; instance?.destroy(); });
</script>

<template>
 <section class="article-comments" aria-labelledby="comments-title">
  <h2 id="comments-title">{{ text.title }}<small>{{ text.shared }}</small></h2>
  <p class="comments-hint">{{ text.hint }}</p>
  <div v-if="state !== 'ready'" class="comments-status" role="status">
   <p>{{ state === 'error' ? text.error : text.loading }}</p>
   <button v-if="state === 'error'" type="button" @click="load">{{ text.retry }}</button>
  </div>
  <div ref="host" class="comments-widget" />
 </section>
</template>

<style scoped>
/* Waline's own variables, mapped onto the design tokens so both themes follow the site. */
.article-comments {
 margin-top: 3rem;
 scroll-margin-top: 5rem;
 --waline-font-size: var(--fs-sub);
 --waline-theme-color: var(--accent-solid);
 --waline-active-color: var(--accent);
 --waline-color: var(--text-1);
 --waline-light-grey: var(--text-3);
 --waline-dark-grey: var(--text-2);
 --waline-white: var(--on-accent);
 --waline-bg-color: var(--surface-raised);
 --waline-bg-color-light: var(--fill-1);
 --waline-bg-color-hover: var(--fill-2);
 --waline-border-color: var(--hairline);
 --waline-border: 1px solid var(--hairline);
 --waline-disable-bg-color: var(--fill-1);
 --waline-disable-color: var(--text-3);
 --waline-bq-color: var(--hairline-strong);
 --waline-info-bg-color: var(--fill-1);
 --waline-info-color: var(--text-3);
 --waline-avatar-radius: 50%;
 --waline-badge-color: var(--accent);
 --waline-code-bg-color: var(--surface-sunken);
}
.article-comments h2 { display: flex; align-items: baseline; gap: .6rem; font: 700 var(--fs-h3) var(--font-display); color: var(--text-1); }
.article-comments h2 small { font-size: var(--fs-foot); font-weight: 500; color: var(--text-3); }
.comments-hint { margin: .4rem 0 1rem; font-size: var(--fs-foot); line-height: 1.7; color: var(--text-3); }
.comments-status { padding: 1.4rem 0; font-size: var(--fs-foot); color: var(--text-3); }
.comments-status button { margin-top: .75rem; color: var(--accent); text-decoration: underline; }
.comments-widget { min-width: 0; }
.comments-widget :deep(.wl-panel) { margin: 0 0 1.4rem; border-radius: var(--r-lg); background: var(--surface-raised); box-shadow: inset 0 0 0 1px var(--hairline); border: 0; }
.comments-widget :deep(.wl-header) { border-bottom: 1px solid var(--hairline); }
.comments-widget :deep(.wl-header label) { font-size: var(--fs-foot); color: var(--text-3); }
.comments-widget :deep(.wl-header input),
.comments-widget :deep(.wl-editor) { font-family: inherit; font-size: var(--fs-sub); line-height: 1.75; color: var(--text-1); }
.comments-widget :deep(.wl-editor) { min-height: 6.5rem; }
.comments-widget :deep(textarea:focus-visible) { outline: 2px solid var(--accent); outline-offset: -2px; }
.comments-widget :deep(.wl-btn) { min-height: 2.25rem; padding: 0 1rem; border-radius: var(--r-pill); font-weight: 600; }
.comments-widget :deep(.wl-btn.primary) { box-shadow: inset 0 1px 0 rgba(255, 255, 255, .3); }
.comments-widget :deep(.wl-card-item) { padding: .6rem .2rem; }
.comments-widget :deep(.wl-card) { border-bottom: 1px solid var(--hairline); }
.comments-widget :deep(.wl-content) { color: var(--text-2); line-height: 1.75; }
.comments-widget :deep(.wl-power) { font-size: 11px; color: var(--text-3); }
</style>
