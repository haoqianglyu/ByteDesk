export type Locale = 'zh' | 'en';
export const locales: Locale[] = ['zh', 'en'];
/** Article categories, in the order of the list filter. */
export const categoryIds = ['make', 'code', 'travel', 'daily', 'pets'] as const;
export type Category = typeof categoryIds[number];
export const categoryHref = (locale: Locale, category: Category) => `/${locale}/category/${category}/`;
export const otherLocale = (locale: Locale): Locale => locale === 'zh' ? 'en' : 'zh';
export const messages = {
  zh: {
    brand: '字节桌面', tagline: '记录代码，也记录灵感。', skip: '跳到正文', navigation: '主导航', filter: '分类',
    posts: '文章', travel: '旅游', series: '小布同学', projects: '项目', about: '关于',
    all: '全部', pets: '宠物', daily: '日常', code: '代码', make: '造物', lab: '实验室',
    language: '切换到英文', theme: '切换深浅色', rss: '订阅 RSS', since: '始于 2026',
    search: '搜索', searchPlaceholder: '搜索文章和项目', searchEmpty: '没有找到', searchFailed: '搜索暂时用不了，请稍后再试', searchRecent: '最近的文章', cancel: '取消',
    noTravel: '还没有写游记。', noPosts: '这里还没有文章。', backHome: '回首页', tag: '标签', clearTag: '看全部', inChinese: '中文',
    minutes: '分钟', toc: '本文目录', tags: '标签', route: '路线',
    missing: '这篇内容暂时没有英文译文，以下展示中文原文。', missingLink: '查看中文原文',
    seriesPosition: '第 {n} 篇，共 {total} 篇', seriesPager: '专题翻页', seriesPrev: '上一篇', seriesNext: '下一篇', seriesStage: '当前阶段', seriesGoal: '目标', seriesUpcoming: '还没写',
    seriesNoPosts: '这个专题还没有中文文章。', seriesOtherLanguage: '查看英文版',
    copy: '复制', copied: '已复制', copyFailed: '复制失败',
    imageOpen: '看大图', imageClose: '关闭', imagePrev: '上一张', imageNext: '下一张', original: '打开原图',
    sceneRun: '运行', scenePause: '暂停', sceneResume: '继续', sceneFullscreen: '全屏', sceneLoading: '正在加载…', sceneFailed: '这台设备暂时跑不起来，上面是静态图。', sceneReduced: '系统开了「减少动态效果」，这里只显示静止画面。',
    categoryDescription: { pets: '柔软的小伙伴，和那些被治愈的瞬间。', daily: '平凡日子里，也有闪闪发光的小事。', travel: '走远一点，让世界成为灵感。', code: '把问题拆开，把想法写成代码。', make: '自己动手造东西：机器人、打印件和一路上的错。' },
  },
  en: {
    brand: 'ByteDesk', tagline: 'A home for code and ideas.', skip: 'Skip to content', navigation: 'Main navigation', filter: 'Categories',
    posts: 'Posts', travel: 'Travel', series: 'Xiaobu', projects: 'Projects', about: 'About',
    all: 'All', pets: 'Pets', daily: 'Daily', code: 'Code', make: 'Make', lab: 'Lab',
    language: 'Switch to Chinese', theme: 'Switch between light and dark', rss: 'RSS', since: 'Since 2026',
    search: 'Search', searchPlaceholder: 'Search posts and projects', searchEmpty: 'Nothing found', searchFailed: 'Search is unavailable right now', searchRecent: 'Recent posts', cancel: 'Cancel',
    noTravel: 'No travel stories yet.', noPosts: 'No posts here yet.', backHome: 'Back home', tag: 'Tag', clearTag: 'Show all', inChinese: 'in Chinese',
    minutes: 'min', toc: 'On this page', tags: 'Tags', route: 'Route',
    missing: 'An English translation is not available yet. The original Chinese story is shown below.', missingLink: 'Read the Chinese original',
    seriesPosition: 'Part {n} of {total}', seriesPager: 'Series navigation', seriesPrev: 'Previous', seriesNext: 'Next', seriesStage: 'Current stage', seriesGoal: 'Goal', seriesUpcoming: 'Not written yet',
    seriesNoPosts: 'There are no English posts in this series yet. The diary is being written in Chinese first.', seriesOtherLanguage: 'Read the Chinese edition',
    copy: 'Copy', copied: 'Copied', copyFailed: 'Copy failed',
    imageOpen: 'Enlarge', imageClose: 'Close', imagePrev: 'Previous image', imageNext: 'Next image', original: 'Open original',
    sceneRun: 'Run', scenePause: 'Pause', sceneResume: 'Resume', sceneFullscreen: 'Full screen', sceneLoading: 'Loading…', sceneFailed: 'It could not run on this device. The picture above is a still.', sceneReduced: 'Reduced motion is on, so this shows a still frame.',
    categoryDescription: { pets: 'Little companions. A softer way to see the world.', daily: 'Finding something lovely in the ordinary.', travel: 'A little further from home, a little closer to wonder.', code: 'Breaking down problems. Bringing ideas to life.', make: 'Building things by hand: robots, prints, and the mistakes along the way.' },
  },
};
export const ui = (locale: Locale) => messages[locale];
/** Tag for content that may be shown on a page of the other language. */
export const langTag = (locale: Locale) => locale === 'zh' ? 'zh-CN' : 'en';
/** Calendar date as written in the frontmatter (2026-12-13). */
export const isoDate = (date: Date) => date.toISOString().slice(0, 10);
