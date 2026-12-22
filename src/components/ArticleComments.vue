<script setup lang="ts">
import { importFresh } from '../lib/chunkReload';
import { onMounted, onUnmounted, ref } from 'vue';
import type { WalineInstance } from '@waline/client';
import '@waline/client/waline.css';
import type { Locale } from '../lib/i18n';

const props = defineProps<{ locale: Locale; translationKey: string; serverURL: string }>();
const host = ref<HTMLElement>();
const state = ref<'loading' | 'ready' | 'error'>('loading');
const zh = props.locale === 'zh';
const text = zh ? {
 title: '评论',
 loading: '正在加载评论…',
 error: '评论暂时无法加载，请稍后重试。',
 retry: '重新加载',
 waline: { nick: '昵称', mail: '邮箱', optional: '选填', placeholder: '内容', sofa: '还没有评论。', submit: '提交' },
} : {
 title: 'Comments',
 loading: 'Loading comments…',
 error: 'Comments could not load. Please try again.',
 retry: 'Try again',
 waline: { nick: 'Name', mail: 'Email', optional: 'optional', placeholder: 'Comment', sofa: 'No comments yet.', submit: 'Submit' },
};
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
   locale: text.waline,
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
  // Waline labels the name fields but not the text box.
  host.value.querySelector('.wl-editor')?.setAttribute('aria-label', text.waline.placeholder);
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
  <h2 id="comments-title">{{ text.title }}</h2>
  <div v-if="state !== 'ready'" class="comments-status" role="status">
   <p>{{ state === 'error' ? text.error : text.loading }}</p>
   <button v-if="state === 'error'" type="button" @click="load">{{ text.retry }}</button>
  </div>
  <div ref="host" class="comments-widget" />
 </section>
</template>

<style scoped>
/* Waline's own variables, mapped onto the site's tokens so both themes follow the page. */
.article-comments {
 margin-top: 3rem;
 --waline-font-size: var(--fs-sub);
 --waline-theme-color: var(--accent);
 --waline-active-color: var(--accent);
 --waline-color: var(--text-1);
 --waline-light-grey: var(--text-3);
 --waline-dark-grey: var(--text-2);
 --waline-white: var(--surface-reading);
 --waline-bg-color: var(--surface-reading);
 --waline-bg-color-light: var(--fill-1);
 --waline-bg-color-hover: var(--fill-2);
 --waline-border-color: var(--hairline-strong);
 --waline-border: 1px solid var(--hairline-strong);
 --waline-disable-bg-color: var(--fill-1);
 --waline-disable-color: var(--text-3);
 --waline-bq-color: var(--hairline-strong);
 --waline-info-bg-color: var(--fill-1);
 --waline-info-color: var(--text-3);
 --waline-badge-color: var(--accent);
 --waline-code-bg-color: var(--surface-raised);
 --waline-box-shadow: none;
}
h2 { font-size: var(--fs-read); line-height: 2rem; }
.comments-status { padding: 1rem 0; color: var(--text-2); }
.comments-status button { height: 2.75rem; color: var(--accent); }
.comments-widget { min-width: 0; }
.comments-widget :deep(.wl-comment) { margin-bottom: 1rem; }
.comments-widget :deep(.wl-panel) { margin: .5rem 0 0; border: 0; border-radius: 0; background: none; overflow: visible; }
.comments-widget :deep(.wl-header) { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; align-items: end; padding: 0; border: 0; overflow: visible; }
.comments-widget :deep(.wl-header.item1) { grid-template-columns: 1fr; }
.comments-widget :deep(.wl-header-item) { display: block; border: 0; }
.comments-widget :deep(.wl-header label) { display: block; text-align: start; min-width: 0; padding: 0 0 .375rem; font-size: var(--fs-foot); line-height: 1.25rem; color: var(--text-2); }
/* 16px at least: iOS zooms the page into smaller fields. */
.comments-widget :deep(.wl-header input),
.comments-widget :deep(.wl-editor) { box-sizing: border-box; width: 100%; border: 1px solid var(--text-3); border-radius: var(--r-xs); background: none; color: var(--text-1); font: 1rem/1.75 var(--font-sans); }
.comments-widget :deep(.wl-header input) { height: 2.75rem; padding: 0 .75rem; }
.comments-widget :deep(.wl-editor) { display: block; min-height: 7rem; margin: 1rem 0 0; padding: .5rem .75rem; }
.comments-widget :deep(:is(.wl-header input, .wl-editor):focus) { outline: 2px solid var(--text-1); outline-offset: -1px; background: none; }
.comments-widget :deep(.wl-footer) { margin: .75rem 0 0; }
.comments-widget :deep(.wl-btn) { min-height: 2.75rem; padding: 0 1.25rem; border: 1px solid var(--text-3); border-radius: var(--r-xs); background: none; color: var(--text-1); font-size: var(--fs-sub); }
.comments-widget :deep(.wl-btn:hover) { border-color: var(--text-1); }
.comments-widget :deep(.wl-action) { width: 2.75rem; height: 2.75rem; color: var(--text-2); }
.comments-widget :deep(.wl-card) { border-color: var(--hairline-strong); }
.comments-widget :deep(.wl-card-item) { padding: .5rem 0; }
.comments-widget :deep(.wl-content) { color: var(--text-1); line-height: 1.75; }
.comments-widget :deep(.wl-empty) { padding: .5rem 0; color: var(--text-2); font-size: var(--fs-sub); text-align: start; }
.comments-widget :deep(.wl-meta-head) { padding: .5rem 0; }
.comments-widget :deep(.wl-sort li) { font-size: var(--fs-foot); }
.comments-widget :deep(.wl-power) { padding: .5rem 0; font-size: var(--fs-foot); color: var(--text-3); }
.comments-widget :deep(:is(.wl-text-number, a.wl-action)),
.comments-widget :deep(:has(.wl-empty) > .wl-meta-head) { display: none; }
</style>
