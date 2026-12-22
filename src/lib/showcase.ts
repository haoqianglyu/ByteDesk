import type { Locale } from './i18n';
import { zojiContent } from './zoji';
import { letterfoldContent } from './letterfold';
export function showcaseItems(locale: Locale) {
 const zh = locale === 'zh';
 const zoji = zojiContent(locale);
 const letterfold = letterfoldContent(locale);
 return [
  { slug: 'zoji', category: 'projects' as const, title: zoji.title, description: zoji.description, tags: ['iOS', 'Zoji', '爪记', zh ? '宠物' : 'Pets'], status: zh ? '已上架' : 'Available', href: `/${locale}/projects/zoji/` },
  { slug: 'letterfold', category: 'projects' as const, title: letterfold.title, description: letterfold.tagline, tags: ['iOS', 'Letterfold', '折信', zh ? '解谜' : 'Puzzle'], status: zh ? '已上架' : 'Available', href: letterfold.href },
  { slug: 'glass-playground', category: 'lab' as const, title: zh ? '玻璃的另一面' : 'Through the glass', description: zh ? '试着改变透明度、模糊与色彩，看看一张界面卡片如何变得不同。' : 'Explore how opacity, blur and color change the character of an interface.', tags: ['Vue', 'CSS', zh ? '交互实验' : 'Interaction'], status: zh ? '可交互' : 'Interactive', href: `/${locale}/lab/glass-playground/` },
  { slug: 'logo-study', category: 'lab' as const, title: zh ? '在两片之间' : 'Between the pieces', description: zh ? '把网站的标记变成立体，转动、展开，在玻璃和金属之间观察光。' : 'A dimensional study of the site mark. Rotate, separate, and explore glass and metal.', tags: ['Three.js', 'Vue', zh ? '立体实验' : '3D study'], status: zh ? '可交互' : 'Interactive', href: `/${locale}/lab/logo-study/` },
  { slug: 'pdf-reports', category: 'lab' as const, title: zh ? '报告拆分台' : 'Report splitter', description: zh ? '智能识别同一 PDF 中不同页数的报告，按编号命名，一次打包带走。' : 'Detect reports with mixed page counts, name them by number, and download one ZIP.', tags: ['PDF', 'OCR', zh ? '本地处理' : 'Local processing'], status: zh ? '可使用' : 'Ready to use', href: `/${locale}/lab/pdf-reports/` },
  { slug: 'bytedesk', category: 'projects' as const, title: 'ByteDesk', description: zh ? '你正在看的这个网站，怎么做的、用了什么。' : 'The website you are reading: how it is made and what it runs on.', tags: ['Astro', 'Vue', 'R2'], status: zh ? '一直在改' : 'Always changing', href: `/${locale}/projects/bytedesk/` },
 ];
}
