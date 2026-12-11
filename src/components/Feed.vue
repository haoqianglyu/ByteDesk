<script setup lang="ts">
import { computed, ref, onMounted } from 'vue';
import Icon from './Icon.vue';
import { ui, dateLabel, sectionGroups, type Locale, type Category } from '../lib/i18n';
import type { PostCard } from '../lib/content';
import { seriesById, type SeriesCard } from '../lib/series';
// Post list for the home page (no category: 全部 / 生活 / 创作 filter) and the category pages (tag chips).
const props = defineProps<{ locale: Locale; posts: PostCard[]; category?: Category; series?: SeriesCard[] }>();
const t = computed(() => ui(props.locale));
const counted = (n: number, one = t.value.postCountOne, many = t.value.postCount) => (n === 1 ? one : many).replace('{n}', String(n));
const view = ref<'grid' | 'list'>('grid');
const tag = ref('');
const group = ref<'' | 'life' | 'create'>('');
onMounted(() => { tag.value = new URLSearchParams(window.location.search).get('tag') || ''; });
const inGroup = (p: PostCard) => !group.value || (sectionGroups.find(g => g.label === group.value)!.ids as readonly string[]).includes(p.category);
const scoped = computed(() => props.posts.filter(p => !props.category || p.category === props.category));
// The seven most used tags, plus the active one from ?tag= when it is not among them.
const tags = computed(() => {
 const uses = new Map<string, number>();
 for (const item of scoped.value.flatMap(p => p.tags)) uses.set(item, (uses.get(item) ?? 0) + 1);
 const top = [...uses].sort((a, b) => b[1] - a[1]).slice(0, 7).map(([item]) => item);
 return tag.value && !top.includes(tag.value) ? [...top, tag.value] : top;
});
const visible = computed(() => scoped.value.filter(p => inGroup(p) && (!tag.value || p.tags.includes(tag.value))));
const groupLabel = computed(() => props.category && sectionGroups.find(g => (g.ids as readonly string[]).includes(props.category!))?.label);
const href = (p: PostCard) => `/${props.locale}/posts/${p.slug}/`;
const seriesLabel = (p: PostCard) => { const s = seriesById(p.series); return s && p.seriesOrder ? `${s.shortTitle[props.locale]} · ${t.value.seriesPart.replace('{n}', String(p.seriesOrder))}` : ''; };
const clear = () => { tag.value = ''; group.value = ''; };
</script>
<template>
 <div :class="['feed', { 'feed-home': !category }]">
  <header v-if="category" class="list-head">
   <p class="eyebrow"><Icon :name="category" :size="14"/><span>{{ groupLabel ? `${t[groupLabel]} · ` : '' }}<span class="num">{{ counted(scoped.length) }}</span></span></p>
   <h1>{{ t[category] }}</h1>
   <p class="list-sub">{{ t.categoryDescription[category] }}</p>
  </header>
  <section v-if="series?.length" class="series-cards" :aria-label="t.series"><a v-for="item in series" :key="item.id" :href="item.href" class="series-card" data-series-card><span class="series-card-cover"><img :src="item.cover" :alt="item.coverAlt" :width="item.coverWidth" :height="item.coverHeight" loading="lazy"/></span><span class="series-card-copy"><span class="eyebrow">{{ t.series }} · {{ t.seriesOngoing }} · {{ counted(item.count, t.seriesCountOne, t.seriesCount) }}{{ item.inSource ? ` · ${t.inChinese}` : '' }}</span><strong>{{ item.title }}</strong><span class="series-card-intro">{{ item.intro }}</span><span class="series-card-stage">{{ item.stage }}</span><span class="series-card-cta">{{ t.seriesEnter }}<Icon name="arrow" :size="15"/></span></span></a></section>
  <section :id="category ? undefined : 'all'" class="stories-section" :aria-label="category ? t[category] : t.recent">
   <div class="sec-head">
    <h2>{{ category ? t.all : t.recent }}</h2><span class="count num">{{ counted(visible.length) }}</span>
    <div v-if="!category" class="seg" role="group" :aria-label="t.filterSections"><button :aria-pressed="group === ''" @click="group = ''">{{ t.allShort }}</button><button :aria-pressed="group === 'life'" @click="group = 'life'">{{ t.tabLife }}</button><button :aria-pressed="group === 'create'" @click="group = 'create'">{{ t.tabCreate }}</button></div>
    <div class="view-switch" role="group"><button :aria-label="t.viewGrid" :aria-pressed="view === 'grid'" @click="view = 'grid'"><Icon name="grid" :size="16"/></button><button :aria-label="t.viewList" :aria-pressed="view === 'list'" @click="view = 'list'"><Icon name="list" :size="18"/></button></div>
   </div>
   <div class="tag-filter" v-if="category ? tags.length : tag"><button @click="tag = ''" :aria-pressed="!tag" :class="{ active: !tag }">{{ t.allShort }}</button><button v-for="item in category ? tags : [tag]" :key="item" @click="tag = tag === item ? '' : item" :aria-pressed="tag === item" :class="{ active: tag === item }"># {{ item }}</button></div>
   <div :class="['post-grid', { 'post-list': view === 'list' }]">
    <article v-for="post in visible" :key="post.slug" class="post-card"><a :href="href(post)" class="card-link"><div class="card-visual"><img v-if="post.cover" :src="post.cover" :alt="post.coverAlt || post.title" loading="lazy" width="1200" height="800"/><div v-else :class="['card-blank', `color-${post.category}`]"><Icon :name="post.category" :size="34"/></div><span class="card-sample" v-if="post.sample">{{ t.sample }}</span></div><div class="card-content"><div class="card-meta"><em :class="`color-${post.category}`">{{ t[post.category] }}</em><span v-if="seriesLabel(post)" class="card-series">{{ seriesLabel(post) }}</span><span class="num">{{ dateLabel(post.date, locale) }}</span></div><h3>{{ post.title }}</h3><p>{{ post.description }}</p></div></a></article>
   </div>
   <div v-if="!visible.length" class="empty-state"><Icon name="folder" :size="34"/><h3>{{ t.noEntries }}</h3><p>{{ t.emptyHint }}</p><button v-if="tag || group" class="btn" @click="clear">{{ t.clear }}</button></div>
  </section>
  <footer class="feed-footer">{{ t.footer }}</footer>
 </div>
</template>
