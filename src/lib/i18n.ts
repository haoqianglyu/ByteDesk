export type Locale = 'zh' | 'en';
export const locales: Locale[] = ['zh', 'en'];
export const categoryIds = ['pets', 'daily', 'travel', 'code', 'make'] as const;
export const sectionIds = [...categoryIds, 'lab', 'projects'] as const;
export type Section = typeof sectionIds[number];
export const sectionGroups = [{ label: 'life', ids: ['pets', 'daily', 'travel'] }, { label: 'create', ids: ['code', 'make', 'lab', 'projects'] }] as const;
export const sectionHref = (locale: Locale, section: Section) => section === 'lab' || section === 'projects' ? `/${locale}/${section}/` : `/${locale}/category/${section}/`;
export type Category = typeof categoryIds[number];
export const messages = {
  zh: {
    brand: '字节桌面', tagline: '记录代码，也记录灵感。', subtitle: '在代码与生活之间，留下一些值得记住的瞬间。',
    home: '首页', all: '全部内容', categories: '我的收藏夹', library: '资料库', latest: '最近更新',
    pets: '宠物', daily: '日常', travel: '旅游', code: '代码', make: '造物', about: '关于我', projects: 'App 与项目', lab: '实验室', life: '生活记录', create: '创作空间', results: '条结果',
    search: '搜索文章、实验、项目…', searchTitle: '搜索全站', searchHint: '试试「Vue」「照片」或「旅行」',
    empty: '还没有找到相关内容', emptyHint: '换一个关键词，或看看其他分类。', clear: '清除筛选',
    featured: '桌面精选', recent: '最近的记录', explore: '随处看看', read: '打开阅读', allPosts: '查看全部',
    sample: '示例内容', demo: '预览版 · 当前文章与照片均为示例', entries: '篇记录', photo: '照片',
    theme: '外观', light: '浅色', dark: '深色', system: '跟随系统', language: '切换至英文',
    close: '关闭', navigation: '主导航', brandSub: '代码与生活的存档', searchShort: '搜索', more: '更多', settings: '外观、语言、壁纸与订阅',
    tabLife: '生活', tabCreate: '创作', tabAbout: '关于', languageName: 'English', languageShort: 'EN',
    wallpaper: '壁纸', viewWallpaper: '欣赏壁纸', exitWallpaper: '退出', pauseWallpaper: '暂停', playWallpaper: '继续', wallpaperLoading: '正在加载壁纸…', wallpaperFailed: '暂时无法加载动态壁纸', subscribe: '订阅',
    viewGrid: '卡片视图', viewList: '列表视图', back: '返回', toc: '本文目录', minutes: '分钟阅读',
    copy: '复制代码', copied: '已复制', copyFailed: '复制失败，请手动选择', imageClose: '关闭大图',
    share: '分享', linkCopied: '链接已复制', seriesToc: '专题目录',
    imageHint: '点击查看大图', original: '打开原图', note: '桌面便签', noteText: '让好奇心常驻。\n写一点代码，\n也收藏一点生活。',
    online: '欢迎来我的桌面坐坐', footer: 'A home for code and ideas.', tags: '标签', rss: '订阅 RSS',
    missing: '这篇内容暂时没有英文译文，以下展示中文原文。', missingLink: '查看中文原文',
    categoryDescription: { pets: '柔软的小伙伴，和那些被治愈的瞬间。', daily: '平凡日子里，也有闪闪发光的小事。', travel: '走远一点，让世界成为灵感。', code: '把问题拆开，把想法写成代码。', make: '自己动手造东西：机器人、打印件和一路上的错。' },
    series: '专题', seriesPosition: '第 {n} 篇 / 共 {total} 篇', seriesPart: '第 {n} 篇', seriesPrev: '上一篇', seriesNext: '下一篇', seriesSoon: '即将更新', seriesAll: '展开专题目录', seriesCurrent: '正在阅读',
    seriesEnter: '进入专题', seriesCount: '{n} 篇', seriesNavCount: '已更新 {n} / 共 {total} 篇', seriesRead: '阅读', seriesSwipe: '左右滑动看其他篇', seriesSlidePrev: '前一篇', seriesSlideNext: '后一篇', seriesCountOne: '{n} 篇', seriesPublished: '已发布', seriesStage: '当前阶段', seriesGoal: '目标', seriesUpcoming: '还没写', seriesOther: '其他篇目', seriesChapterEmpty: '这一章还没有文章。', seriesContents: '目录',
    seriesNoPosts: '这个专题还没有中文文章。', seriesOtherLanguage: '查看英文版',
    seriesOngoing: '连载中', seriesUpdated: '连载中 · 已更新 {n} 篇', seriesPlanned: '计划 {n} 篇', seriesLatest: '最新', seriesStart: '从第 1 篇开始读', seriesReadLatest: '读最新一篇', buildProgress: '造机进度', allShort: '全部', postCount: '{n} 篇', postCountOne: '{n} 篇', inChinese: '中文', filterSections: '按分区筛选',
    month: '九月', since: '始于 2026', pinned: '置顶', next: '继续探索', noEntries: '这里还没有记录',
  },
  en: {
    brand: 'ByteDesk', tagline: 'A home for code and ideas.', subtitle: 'Small stories from the space between code and everyday life.',
    home: 'Home', all: 'All stories', categories: 'FAVORITES', library: 'LIBRARY', latest: 'Recently updated',
    pets: 'Pets', daily: 'Daily', travel: 'Travel', code: 'Code', make: 'Make', about: 'About', projects: 'Apps & Projects', lab: 'Lab', life: 'LIFE', create: 'CREATE', results: 'results',
    search: 'Search stories, experiments…', searchTitle: 'Search the site', searchHint: 'Try “Vue”, “photos” or “travel”',
    empty: 'No stories found', emptyHint: 'Try another keyword or explore a different category.', clear: 'Clear filters',
    featured: 'ON THE DESKTOP', recent: 'Recent stories', explore: 'A little of everything', read: 'Read the story', allPosts: 'View all',
    sample: 'Sample', demo: 'Preview · All stories and photographs are samples', entries: 'stories', photo: 'Photo',
    theme: 'Appearance', light: 'Light', dark: 'Dark', system: 'System', language: 'Switch to Chinese',
    close: 'Close', navigation: 'Main navigation', brandSub: 'Code & life, collected', searchShort: 'Search', more: 'More', settings: 'Appearance, language, wallpaper and RSS',
    tabLife: 'Life', tabCreate: 'Create', tabAbout: 'About', languageName: '中文', languageShort: '中',
    wallpaper: 'Wallpaper', viewWallpaper: 'View wallpaper', exitWallpaper: 'Exit', pauseWallpaper: 'Pause', playWallpaper: 'Play', wallpaperLoading: 'Loading wallpaper…', wallpaperFailed: 'This wallpaper is unavailable', subscribe: 'Subscribe',
    viewGrid: 'Grid view', viewList: 'List view', back: 'Back', toc: 'ON THIS PAGE', minutes: 'min read',
    copy: 'Copy code', copied: 'Copied', copyFailed: 'Copy failed; select manually', imageClose: 'Close image',
    share: 'Share', linkCopied: 'Link copied', seriesToc: 'Series contents',
    imageHint: 'Click to enlarge', original: 'Open original', note: 'A SMALL REMINDER', noteText: 'Stay curious.\nWrite a little code.\nCollect a little life.',
    online: 'Make yourself at home', footer: 'A home for code and ideas.', tags: 'Tags', rss: 'Subscribe via RSS',
    missing: 'An English translation is not available yet. The original Chinese story is shown below.', missingLink: 'Read the Chinese original',
    categoryDescription: { pets: 'Little companions. A softer way to see the world.', daily: 'Finding something lovely in the ordinary.', travel: 'A little further from home, a little closer to wonder.', code: 'Breaking down problems. Bringing ideas to life.', make: 'Building things by hand: robots, prints, and the mistakes along the way.' },
    series: 'SERIES', seriesPosition: 'Part {n} of {total}', seriesPart: 'Part {n}', seriesPrev: 'Previous', seriesNext: 'Next', seriesSoon: 'Coming soon', seriesAll: 'Series contents', seriesCurrent: 'Reading now',
    seriesEnter: 'Open the series', seriesCount: '{n} posts', seriesNavCount: '{n} of {total} published', seriesRead: 'Read', seriesSwipe: 'Swipe to browse the series', seriesSlidePrev: 'Previous card', seriesSlideNext: 'Next card', seriesCountOne: '{n} post', seriesPublished: 'Published', seriesStage: 'Current stage', seriesGoal: 'Goal', seriesUpcoming: 'Not written yet', seriesOther: 'More posts', seriesChapterEmpty: 'No posts in this chapter yet.', seriesContents: 'CONTENTS',
    seriesNoPosts: 'There are no English posts in this series yet. The diary is being written in Chinese first.', seriesOtherLanguage: 'Read the Chinese edition',
    seriesOngoing: 'Ongoing', seriesUpdated: 'Ongoing · {n} parts so far', seriesPlanned: '{n} planned', seriesLatest: 'Latest', seriesStart: 'Start with part 1', seriesReadLatest: 'Read the latest', buildProgress: 'Build progress', allShort: 'All', postCount: '{n} stories', postCountOne: '{n} story', inChinese: 'in Chinese', filterSections: 'Filter by section',
    month: 'SEPTEMBER', since: 'EST. 2026', pinned: 'Pinned', next: 'Keep exploring', noEntries: 'No stories here yet',
  },
};
export const ui = (locale: Locale) => messages[locale];
export const categoryLabel = (locale: Locale, category: Category) => messages[locale][category];
export const dateLabel = (date: string | Date, locale: Locale) => new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(date));
