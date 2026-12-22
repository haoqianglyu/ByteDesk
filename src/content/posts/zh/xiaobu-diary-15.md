---
title: "小布同学 03｜履带转起来，右手臂也动了"
description: "履带 5 伏转起来，电流 0.128 安。小臂打了三版，夹爪返工，右手臂跑完 24 个动作，还差最后 4 毫米合不拢。"
locale: "zh"
translationKey: "xiaobu-diary-15"
category: "make"
series: "xiaobu"
seriesOrder: 3
seriesChapter: "next"
date: "2026-12-13"
tags: ["小布同学", "机器人", "3D打印", "履带", "舵机"]
cover: "make/2026/2026-12-13-xiaobu-19/00-cover.jpg"
coverAlt: "装好的右手臂伸直架在黑色支架上，后面衬着一张白纸"
minutes: 2
featured: false
draft: false
sample: false
---

## 1. 履带

12 月 11 号晚上装好通电，5 伏、限流 1 安。电流 0.128 安，合格线 0.35 安，没有跳齿声。

<video src="https://img.haoqianglyu.com/make/2026/2026-12-11-xiaobu-15/03-first-run.mp4" poster="https://img.haoqianglyu.com/make/2026/2026-12-11-xiaobu-15/03-first-run-poster.jpg" width="568" height="320" controls muted loop playsinline preload="metadata" aria-label="履带试验架通电后，黑色履带绕着两个轮子匀速转动"></video>

装的时候改了两处：螺母要先按进六角窝，再拧螺丝；法兰是光孔，4 颗螺丝背面各加一个螺母。

## 2. 小臂打了三版

手腕舵机的插头宽 10 毫米，出线口只有 6×4.5。

1. 第一版：把支点孔当成出线孔磨大，报废。
2. 第二版：出口开错了一头，作废。
3. 第三版：照实物照片画，加线槽，出口改成 12.5×8.5，装上了。

![小臂第三版示意图：线从舵机底角出来，沿墙角线槽走到靠肘那头的方口](https://img.haoqianglyu.com/make/2026/2026-12-12-xiaobu-17/04-forearm-v3-diagram.png)

## 3. 夹爪返工

连杆只靠一颗偏心螺丝固定，不绕舵机轴转；零件之间没留余量，想补一颗中心螺丝也装不进。改成两颗螺丝锁住，手掌和右内连杆重打。

新规矩：只有舵机槽、轴承、销孔、齿轮卡紧，其他零件之间至少留 1 毫米，走线口多留 2 毫米。

## 4. 装手臂

| 问题 | 处理 |
|---|---|
| 舵盘螺丝比设计长 | 连杆加厚，配打印垫圈 |
| 夹爪小齿轮咬合浅，装错一齿 | 拆下重装，以后换金属齿轮 |
| 手腕绕着螺丝转 | 装上底板短轴，多一个支点 |
| 肩舵盘打滑 | 对准花键齿，压到底 |
| 肩背板螺丝孔裂了 | 以后孔离边至少 4 毫米 |

## 5. 动起来

先摆好姿势，把舵机读数存成零点，再跑一套 24 个动作。速度从每秒 25° 加到 60°，没有过载。

<video src="https://img.haoqianglyu.com/make/2026/2026-12-13-xiaobu-19/01-arm-demo.mp4" poster="https://img.haoqianglyu.com/make/2026/2026-12-13-xiaobu-19/00-poster.jpg" width="1280" height="720" controls muted playsinline preload="metadata" aria-label="右手臂演示：夹爪开合、手腕左右转、肘和肩抬起放下"></video>

还没解决的：夹爪最后 4 毫米合不拢，等第二阶段换金属齿轮；手腕转动有顿挫。履带还差连续转 10 分钟的验收。

模型和装配说明都在 GitHub：

[github.com/clawchitu/xiaobu-robot](https://github.com/clawchitu/xiaobu-robot)

---

> **这一篇的错和对**
>
> - ❌ 断电前没把手臂放低，大臂摔到桌上。
> - ✅ 带线的零件先看实物再画，慢速跑通再提速。
