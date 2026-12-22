---
title: "占位文章：代码块、引用和长标题，长到一行放不下的时候应该怎么换行"
description: "占位摘要。看代码块、行内代码、列表、表格和引用。"
locale: "zh"
translationKey: "placeholder-code"
category: "code"
date: "2026-10-20"
tags: ["占位", "代码"]
minutes: 3
draft: false
---

占位文字，行内代码 `npm run dev:placeholder` 夹在中间。

## 代码块

```ts
// 注释用最淡的文字色
import { readFile } from 'node:fs/promises';
export async function load(path: string, limit = 12): Promise<string> {
  const text = await readFile(path, 'utf8'); // 这一行故意写得很长很长，长到正文栏放不下，用来确认它会横向滚动而不是折行
  return text.slice(0, limit);
}
```

> 占位引用。引用就是缩进加次要文字色，没有竖线。

1. 第一条
2. 第二条
   - 子项

---

### 小标题

占位文字，[一个链接](https://example.com/a/very/long/path/that/has/to/wrap/on/a/phone)。

| 第一列标题 | 第二列标题 | 第三列标题 | Fourth column | Fifth column |
| --- | --- | --- | --- | --- |
| 12.39 毫米 | 0.128 安 | 五十五度 | international | configuration |

紧跟在文字下面的照片：
![占位说明：上面没有空行](placeholder:1500x1000)

- 列表里的照片 ![占位说明](placeholder:1500x1000)
