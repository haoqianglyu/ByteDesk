// Writes made-up trips to tmp/placeholder-trips/ to see how the travel map fills up; only the placeholder build reads them.
//   node tests/trips.mjs 1 && npm run dev:placeholder      (0 removes them, up to 20)
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

const trips = [
 ['西雅图 47.61,-122.33', '黄石 44.6,-110.5', '迈阿密 25.76,-80.19', '奥兰多 28.54,-81.38', '洛杉矶 34.05,-118.24', '东京 35.68,139.69'],
 ['东京 35.68,139.69', '京都 35.01,135.77', '大阪 34.69,135.5'], ['首尔 37.55,126.98'], ['香港 22.32,114.17', '澳门 22.2,113.54'],
 ['台北 25.03,121.57'], ['曼谷 13.76,100.5', '清迈 18.79,98.98'], ['新加坡 1.35,103.82', '吉隆坡 3.14,101.69'], ['巴厘岛 -8.65,115.22'],
 ['巴黎 48.86,2.35', '伦敦 51.51,-0.13'], ['罗马 41.9,12.5', '佛罗伦萨 43.77,11.26'], ['冰岛 64.15,-21.94'], ['悉尼 -33.87,151.21', '墨尔本 -37.81,144.96'],
 ['奥克兰 -36.85,174.76'], ['纽约 40.71,-74.01', '波士顿 42.36,-71.06'], ['旧金山 37.77,-122.42', '洛杉矶 34.05,-118.24'], ['檀香山 21.31,-157.86'],
 ['东京 35.68,139.69', '札幌 43.06,141.35'], ['乌鲁木齐 43.83,87.62'], ['开普敦 -33.92,18.42'], ['利马 -12.05,-77.04', '库斯科 -13.53,-71.97'],
];
const dir = 'tmp/placeholder-trips';
rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
trips.slice(0, Number(process.argv[2] ?? trips.length)).forEach((cities, i) => {
 const key = `placeholder-map-${i + 1}`, date = new Date(Date.UTC(2026, 8 - i * 2, 5)).toISOString().slice(0, 10);
 const stops = cities.map(city => { const [name, at] = city.split(' '), [lat, lon] = at.split(','); return `  - { name: "${name}", lat: ${lat}, lon: ${lon}, date: "${date}" }`; });
 writeFileSync(`${dir}/${key}.md`, `---
title: "占位：${cities.map(city => city.split(' ')[0]).slice(0, 2).join('和')}"
description: "占位摘要，只用来看地图。"
locale: "zh"
translationKey: "${key}"
category: "travel"
date: "${date}"
cover: "placeholder:1500x1000"
stops:
${stops.join('\n')}
minutes: 2
---

占位文字。
${cities.map(city => `\n## ${city.split(' ')[0]}\n\n占位文字。\n`).join('')}`);
});
