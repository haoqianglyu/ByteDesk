# ByteDesk 内容更新

## 本地开发

使用 Node.js 24.x 和 npm 11 或更新版本，与 `.nvmrc` 和 CI 保持一致。

```sh
npm ci
npm run dev
```

打开终端显示的本地地址，默认中文首页为 `http://127.0.0.1:4321/zh/`。Astro 7 会在后台运行开发服务，可用 `npx astro dev status` 查看状态、`npx astro dev logs` 查看日志、`npx astro dev stop` 停止。

```sh
npm run check
npm run build
npm test
```

可运行 `npm run verify` 一次完成类型检查、构建与测试。检查覆盖构建产物中的内部链接、文章锚点、双语路由、图片引用和 RSS，并根据 `SITE_URL` 验证本地预览或正式构建的搜索索引规则。CI 使用 `https://haoqianglyu.com` 作为正式网址；本地默认使用预览地址。测试不会逐张下载 R2 图片，新增素材还需打开链接核对。

主要交互和 320/390 像素窄屏已做浏览器检查，手机真机手势仍待验收。提交与发布流程见 [GIT_GUIDE.md](GIT_GUIDE.md)。

## 新建文章或图文日常

在 `src/content/posts/zh/` 下新增一个 `.md` 文件。例如 `my-first-note.md`。当前内容加载器只读取 `.md`，尚未接入 MDX：

```markdown
---
title: "我的第一篇记录"
description: "用一句话描述这篇内容。"
locale: "zh"
translationKey: "my-first-note"
category: "daily"
date: "2026-09-08"
tags: ["生活", "随记"]
cover: "daily/2026/2026-09-08-first-note/01.jpg"
coverAlt: "具体描述图片中能看到的内容"
minutes: 3
draft: true
---

## 今天想记下的事

正文写在这里。
```

- `category` 只能为 `pets`（宠物）、`daily`（日常）、`travel`（旅游）、`code`（代码）、`make`（造物：机器人、3D 打印等动手制作）。
- `translationKey` 是稳定的文章地址标识，使用小写英文字母、数字和连字符。发布后尽量不改，否则旧链接会失效。
- `draft: true` 不会生成对应文章的公开页面，也不进入列表、搜索和 RSS；准备好后改为 `false`。公开仓库中的草稿源码仍可被读取，私人草稿应存放在仓库外。
- 封面可不填。只有旅游列表显示封面小图，专题文章的封面目前不显示。
- 摘要里带单位的数字（「0.128 安」）颜色会深一点。不想要就把 `src/lib/readings.ts` 里的 `EMPHASIZE_READINGS` 改成 `false`。
- `minutes` 是手动填写的预计阅读时间。
- `sample: true` 与草稿一样，不会发布。

## 专题（文章系列）

专题统一定义在 `src/lib/series.ts` 的 `seriesDefinitions`，文章用 frontmatter 加入专题。

### 文章加入专题

```yaml
category: "make"
series: "xiaobu"
seriesOrder: 3
```

- `series` 写专题 id（不是标题），必须是 `series.ts` 中已定义的 id；文章 `category` 必须与专题所属类目一致。
- `seriesOrder` 是正整数，决定专题内的阅读顺序，通常从 1 依次递增；`series` 与 `seriesOrder` 必须同时填写。「第 N 篇」按排序后的实际位置计算，中间留空不影响显示。
- 以上字段写错时构建直接报错，不会静默生成错误页面。
- 中英文各自成列：英文文章设 `locale: "en"`、保留同样的 `series`、`seriesOrder`。只统计同一语言、`draft: false` 的文章；草稿不计入篇数，也不会被链接。

标题写成「小布同学 03｜标题」，竖线前面的部分会显示成浅色。文章标题下面是专题进度的刻度，一篇一格；正文后面是上一篇、下一篇和「第 N 篇，共 M 篇」。

### 专题页

地址为 `/zh/series/<id>/`、`/en/series/<id>/`，显示介绍、当前阶段与目标、按顺序排的文章、还没写的篇目和封面。某语言还没有文章时列出中文原文并说明。专题页自动进入 sitemap 和站内搜索。

### 新增专题和占位

在 `seriesDefinitions` 中追加一项（中英文字段都要填，测试会检查）：

- `id`：小写英文、数字和连字符，发布后不要改（它是专题页地址，也被文章 frontmatter 引用）。
- `category`：所属文章类目，例如 `make`。
- `title` / `shortTitle`：完整标题和短名，`intro`：一句话介绍，`note`：可选，专题页介绍后的补充一句。
- `cover`、`coverWidth`、`coverHeight`、`coverAlt`：封面的 R2 对象键、像素尺寸和描述。例：`make/2026/xiaobu/series-cover.jpg`（1800 × 862）。
- `progress.stage` / `progress.goal`：当前阶段与目标，进展变化时直接修改。
- `placeholders`：还没写的篇目 `{ title, order? }`。填了 `order`（计划的 `seriesOrder`）的，同一序号的文章发布后自动隐藏；没填的要手动删。

排序逻辑在 `src/lib/series.ts`，专题页在 `src/pages/[locale]/series/[id].astro`，界面文案在 `src/lib/i18n.ts`。

## 游记

见 [加一篇游记](docs/加一篇游记.md)。

## 中英文

英文版本放在 `src/content/posts/en/`，设置 `locale: "en"`，并保留相同的 `translationKey`。其标题、描述、标签和正文分别写成英文。

两种语言共用照片地址。缺少翻译时会在目标语言页面明确提示，并展示原文与原文链接，不会自动翻译。`src/lib/i18n.ts` 负责界面文案。

## 图片与 R2

图片桶是 `bytedesk-images`，按文章分类使用 `pets/`、`daily/`、`travel/`、`code/`、`make/` 五个目录（R2 无需预先创建目录，首次上传时自动出现）。按“分类 / 年份 / 日期与主题 / 文件名”上传。

bucket 根目录的 `cat.jpg`、`coffee.jpg`、`lake.jpg` 是已下线示例稿用过的图，保留不删。项目不保存文章照片。

当前公开图片地址：`https://img.haoqianglyu.com`。默认地址记录在 `R2_IMAGES.json` 的 `publicBaseUrl`，也可以在 `.env` 或构建环境中覆盖：

```dotenv
PUBLIC_IMAGE_BASE_URL=https://img.haoqianglyu.com
```

封面 `cover` 写 R2 对象键，例如 `pets/2026/2026-09-08-sunshine/01.jpg`，程序会拼接图片地址。也支持完整 HTTPS 地址。正文 Markdown 图片使用完整地址：

```markdown
![猫咪晒太阳](https://img.haoqianglyu.com/pets/2026/2026-09-08-sunshine/01.jpg)
```

更新流程：先上传图片到 R2，确认图片链接可以打开，再在文章中引用。更换图片时使用新文件名，避免旧缓存。无需把照片复制进项目或提交到 Git。`R2_IMAGES.json` 中保存了示例图的大小与 SHA-256 校验记录。

正文图片需要宽高，页面才能在图片加载前留好位置。上传 R2 后，用本地同一份文件登记到清单：

```sh
node scripts/r2-manifest-add.mjs make/2026/2026-12-05-xiaobu-01 ~/photos/01-toy.jpg ~/photos/02-wifi.jpg
```

对象键为「前缀/文件名」，脚本记录字节数、SHA-256 和像素宽高（支持 JPEG、PNG）。构建时 `src/lib/photos.mjs` 给指向图片域名的 Markdown 图片补上宽高，并排成带说明的照片；清单里没有宽高的 R2 图片会让构建失败。上传前先压缩到网页尺寸（长边 1000–1600 像素）并去掉 EXIF 定位信息，截图里的地址、电话、订单号等先打码。

新内容统一使用自定义图片域名。正文中直接写入的完整图片 URL 不会随 `PUBLIC_IMAGE_BASE_URL` 自动改变，更换图片域名时需要一并更新。R2 不会自动生成缩略图，自动处理流程尚未接入。

## 发布内容

网站已部署在 Cloudflare Workers，正式地址为 [haoqianglyu.com](https://haoqianglyu.com/zh/)，源码在 [GitHub](https://github.com/haoqianglyu/ByteDesk)。自动发布由仓库的 GitHub Actions 流程执行。

每次更新：

1. 新照片先上传 R2，并核对图片链接。
2. 编辑 `.md`，检查中英文关联、日期、分类和图片说明；正式发布的文章设置 `draft: false`。
3. 本地预览后运行 `npm run verify`。测试按仓库里实际的文章检查，增删文章不用改测试。
4. 助手整理改动并完成 `git add`、`git commit`；仓库所有者检查提交后执行 `git push`。使用其他分支时，合并到 `main` 才会发布。
5. 在 [Actions](https://github.com/haoqianglyu/ByteDesk/actions/workflows/ci.yml) 确认 `verify` 和 `deploy` 均通过，再打开正式网站核对文章与图片。

CI 已设置正式 `SITE_URL`，构建时生成正式 canonical、RSS 和 sitemap 地址。本地 `.env` 不会上传到 GitHub；需要影响线上构建的配置，应同步修改仓库配置或工作流。部署详情见 [DEPLOYMENT.md](DEPLOYMENT.md)。

## 实验室与项目

实验室并在项目页里，`/zh/lab/` 仍可单独打开。

- `src/lib/showcase.ts` 管理作品标题、描述、标签、状态与详情地址，同时用于列表和全站搜索。中英文都在这里填写。
- 实验详情在 `src/pages/[locale]/lab/`，交互用独立 Vue 组件实现。`glass-playground.astro` / `GlassPlayground.vue` 可调整模糊、不透明度和颜色；`logo-study.astro` / `LogoStudy.vue` 提供 Three.js 立体标志实验。
- 项目详情在 `src/pages/[locale]/projects/`。太阳系和地球场景在项目页，脚本为 `src/scripts/scene.ts`，静态图在 `public/scenes/`。
- 新增作品时，同步补齐作品清单与双语详情页，sitemap 会从作品清单自动收录详情地址。文章和作品是两种内容：作品暂不进入文章 RSS。
- 新项目截图仍上传 R2，推荐对象键 `projects/项目名/文件名`；实验配图推荐 `lab/实验名/文件名`。不需要提前创建文件夹。Zoji 使用 R2 上的真实上架素材。

### 更新 Zoji 展示

- `src/lib/zoji.ts` 维护应用双语标题、简介、商店地址、六张截图的名称与说明；中文固定中国区 `/cn/`，英文固定美国区 `/us/`。
- `src/pages/[locale]/projects/zoji.astro` 是详情页，截图点开看大图。
- R2 对象位于 `projects/zoji/`：`icon.jpg`，以及 `zh-01-home.png` 到 `zh-06-health-record.png`、对应的 `en-` 六张截图。每套依次为档案、记录、提醒、家庭、医院、健康资料。
- 12 张截图保留原始 1320 × 2868 尺寸，图标为 512 × 512。全部 13 个文件共 9,680,503 字节，2026-09-08 已核对公开访问、图片类型及文件内容，并将 SHA-256 记录到 `R2_IMAGES.json`。
- 后续更新素材先上传 R2，建议使用带版本的新对象键，再更新 `zoji.ts` 引用。不要将图片复制到 `public/` 或 `src/`；原始上架素材留在开发者自己的素材目录。
