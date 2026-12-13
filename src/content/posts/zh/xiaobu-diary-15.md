---
title: "小布同学 05｜履带第一次转起来"
description: "照着手册装履带试验架：第 12 步顺序装不了，法兰是光孔，顶丝在小袋子里。22:32 接上 5 伏，履带转了，电流 0.128 安。"
locale: "zh"
translationKey: "xiaobu-diary-15"
category: "make"
series: "xiaobu"
seriesOrder: 5
seriesChapter: "next"
date: "2026-12-11"
tags: ["小布同学", "机器人", "履带"]
cover: "make/2026/2026-12-11-xiaobu-15/00-cover.jpg"
coverAlt: "手里拿着装好的履带试验架：黑色链节绕着两个黑色轮子合成一圈"
minutes: 3
featured: false
draft: false
sample: false
---

12 月 11 号晚上零件齐了：链节、轮子、试验架，电机和联轴器也到了。照装配手册开装。

## 1. 装的时候卡了三处

1. **手册第 12 步装不了**：先放螺丝再放螺母，螺母在另一侧拧不上。应该先把螺母按进六角窝，再从另一半拧螺丝。Chitu 写手册时顺序没想清楚，当场改了。
2. **轮子固定不住**：联轴器侧面要拧顶丝顶住电机轴。我不知道顶丝是什么，翻包装才找到，在一个小袋子里。
3. **法兰是光孔**：4 颗 M3×30 拧不紧，孔里没有螺纹，Chitu 是按有螺纹画的。每颗在背面加个螺母，在桌上拧好再装回去。

![左：驱动轮装在法兰上，螺丝尾巴从法兰背面露出来；右：手心里两颗很小的黑色顶丝](https://img.haoqianglyu.com/make/2026/2026-12-11-xiaobu-15/01-flange-screws.jpg)

20 节链节绕过两个轮子合拢，调到上边那段手指能按下去 3 到 5 毫米。

## 2. 通电

Chitu 说通电留到明天，我想当晚就通。可调电源 5 伏、限流 1 安，电机是 12 伏的，5 伏只是转得慢。只接电机的两根线，编码器先不接。

22:32，履带转起来了。

<video src="https://img.haoqianglyu.com/make/2026/2026-12-11-xiaobu-15/03-first-run.mp4" poster="https://img.haoqianglyu.com/make/2026/2026-12-11-xiaobu-15/03-first-run-poster.jpg" width="568" height="320" controls muted loop playsinline preload="metadata" aria-label="履带试验架通电后，黑色履带绕着两个轮子匀速转动"></video>

电流 0.128 安，合格线 0.35 安。正转、反转都没有跳齿声。

还差一项：阶段 1 验收要连续转 10 分钟、录完整视频，12 月 20 号前做。

---

> **这一篇的错和对**
>
> - ❌ Chitu：手册第 12 步顺序装不了，法兰按有螺纹画。
> - ✅ 从 5 伏、限流 1 安起步，电流比合格线低一大截。
