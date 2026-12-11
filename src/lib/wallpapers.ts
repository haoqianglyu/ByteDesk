// `ambient` is the wallpaper reduced to colour for the page backdrop: a base plus three soft glows
// (top-left, top-right, bottom). The animated scene itself only runs in the opt-in viewer.
export const wallpapers = [
 { id: 'campfire', zh: '星空 · 篝火相伴', en: 'Starlight · By the Fire', titleZh: '星空相伴', titleEn: 'Under the Stars', descriptionZh: '银河、篝火，还有彼此', descriptionEn: 'The Milky Way, a warm fire, and you', ambient: ['#0b0f1d', '#223a6e', '#343b6c', '#5c3618'] },
 { id: 'earth-night', zh: '地球夜景 · 城市灯光', en: 'Earth at Night · City Lights', titleZh: '地球夜景', titleEn: 'Earth at Night', descriptionZh: '夜间灯光合成 · 缓慢自转', descriptionEn: 'Night-light composite · A rotating world', ambient: ['#090b19', '#23306e', '#2b2f72', '#4c3520'] },
 { id: 'earth', zh: '地球 · 太空视角', en: 'Earth · From Space', titleZh: '地球', titleEn: 'Earth', descriptionZh: '太空视角 · 旋转的蓝色星球', descriptionEn: 'From space · Our blue planet', ambient: ['#08101f', '#183e76', '#1f5482', '#164a4c'] },
 { id: 'solar', zh: '太阳系', en: 'Solar System', titleZh: '太阳系', titleEn: 'Solar System', descriptionZh: '太阳系 · 艺术化模拟', descriptionEn: 'The Solar System · An artistic interpretation', ambient: ['#0b0c19', '#2e2a62', '#1e2a5e', '#5e3618'] },
 { id: 'classic', zh: '经典壁纸', en: 'Classic Wallpaper', titleZh: '经典壁纸', titleEn: 'Classic', descriptionZh: '午夜蓝渐变', descriptionEn: 'A midnight-blue gradient', ambient: ['#0d2035', '#2e5488', '#1d3954', '#38758f'] },
] as const;
export type Wallpaper = typeof wallpapers[number]['id'];
export type AnimatedWallpaper = Exclude<Wallpaper, 'classic'>;
export function savedWallpaper(value: string | null): Wallpaper {
 return wallpapers.some(item => item.id === value) ? value as Wallpaper : 'solar';
}
/** CSS custom properties for the ambient backdrop of a wallpaper. */
export function ambientStyle(id: Wallpaper): Record<string, string> {
 const [base, a, b, c] = wallpapers.find(item => item.id === id)!.ambient;
 return { '--amb-base': base, '--amb-1': a, '--amb-2': b, '--amb-3': c };
}
