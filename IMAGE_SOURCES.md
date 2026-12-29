# 图片来源与授权记录（IMAGE_SOURCES）

本站全部图片资源均存放于仓库 `assets/images/`，并通过构建复制到 `dist/assets/images/`。**页面不引用任何远程图片 URL、外部图床、第三方字体或 CDN 资源。**

- 所有插画均为本项目专门绘制的原创 SVG 矢量图（由 `scripts/make-assets.mjs` 生成，随仓库提交），不含第三方素材。
- `og-cover.png` 由 `scripts/screenshots.mjs` 使用本地 HTML/SVG 资源渲染生成。
- 作者/版权方：Family Wealth Guide 项目（2026）。
- 授权许可：插画与截图采用 **CC BY 4.0**（署名：Family Wealth Guide）；项目代码与构建脚本采用 MIT License（见 `LICENSE`）。
- 未使用任何 Pexels、Unsplash、Freepik、AI 生成位图或要求署名/付费的第三方素材，因此不存在未决的第三方图片授权限制。

## 图片清单

| 文件 | 用途 / 出现位置 | 类型与尺寸 | 来源与作者 | 授权 |
| --- | --- | --- | --- | --- |
| `logo-mark.svg` | 页眉、页脚、结构化数据 Organization logo | 原创 SVG，80×80 | Family Wealth Guide 原创（`scripts/make-assets.mjs`） | CC BY 4.0 |
| `favicon.svg` | 全站浏览器标签图标 | 原创 SVG，64×64 | Family Wealth Guide 原创（`scripts/make-assets.mjs`） | CC BY 4.0 |
| `hero-illustration.svg` | 首页 Hero 主视觉插画 | 原创 SVG，680×560 | Family Wealth Guide 原创（`scripts/make-assets.mjs`） | CC BY 4.0 |
| `module-money-basics.svg` | 家庭财务基础栏目封面、该栏目文章封面/缩略图 | 原创 SVG，1200×675 | Family Wealth Guide 原创（`scripts/make-assets.mjs`） | CC BY 4.0 |
| `module-budgeting.svg` | 预算与消费栏目封面及文章封面 | 原创 SVG，1200×675 | Family Wealth Guide 原创（`scripts/make-assets.mjs`） | CC BY 4.0 |
| `module-emergency.svg` | 应急储备栏目封面及文章封面 | 原创 SVG，1200×675 | Family Wealth Guide 原创（`scripts/make-assets.mjs`） | CC BY 4.0 |
| `module-education.svg` | 子女教育栏目封面及文章封面 | 原创 SVG，1200×675 | Family Wealth Guide 原创（`scripts/make-assets.mjs`） | CC BY 4.0 |
| `module-investing.svg` | 储蓄与投资栏目封面及文章封面 | 原创 SVG，1200×675 | Family Wealth Guide 原创（`scripts/make-assets.mjs`） | CC BY 4.0 |
| `module-retirement.svg` | 养老规划栏目封面及文章封面 | 原创 SVG，1200×675 | Family Wealth Guide 原创（`scripts/make-assets.mjs`） | CC BY 4.0 |
| `module-insurance.svg` | 保险与保障栏目封面及文章封面 | 原创 SVG，1200×675 | Family Wealth Guide 原创（`scripts/make-assets.mjs`） | CC BY 4.0 |
| `module-legacy.svg` | 财富传承栏目封面及文章封面 | 原创 SVG，1200×675 | Family Wealth Guide 原创（`scripts/make-assets.mjs`） | CC BY 4.0 |
| `module-cases.svg` | 家庭案例栏目封面及文章封面 | 原创 SVG，1200×675 | Family Wealth Guide 原创（`scripts/make-assets.mjs`） | CC BY 4.0 |
| `og-cover.png` | Open Graph / Twitter 分享封面（`og:image`、`twitter:image`） | 由本地页面渲染的 PNG，1200×630 | Family Wealth Guide 原创（`scripts/screenshots.mjs`） | CC BY 4.0 |

## 文档截图

`docs/screenshots/` 下的 PNG 均为本项目真实页面截图，由 Playwright 在本地运行站点（`/family-wealth-guide/` 子路径）时生成，用于 README 展示与验收记录，版权与授权同上（CC BY 4.0）。可通过 `npm run screenshots` 重新生成。

## 维护要求

- 新增图片时必须保存在 `assets/images/` 并在本文件补充文件名、来源、作者与授权；
- 禁止在 HTML/CSS/JS 中引用远程图片 URL；
- 图片进入 `dist/` 由构建脚本自动复制，运行 `npm run check` 会校验 `IMAGE_SOURCES.md` 是否覆盖全部图片文件。
