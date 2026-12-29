# 家庭财富指南 · Family Wealth Guide

面向普通家庭的中文财务规划知识平台：**9 大栏目、54 篇原创长文、9 个本地计算工具**。纯静态站点，工具计算与数据保存全部在浏览器本地完成，不收集个人敏感信息。

- 线上地址（GitHub Pages 子路径）：<https://steque.github.io/family-wealth-guide/>
- 仓库地址：<https://github.com/steque/family-wealth-guide>

## 网页截图

以下截图均由 Playwright 在本地实际运行站点（`/family-wealth-guide/` 子路径）时截取，可用 `npm run screenshots` 重新生成。

### 首页（桌面 1440px）

![首页桌面端截图](docs/screenshots/home-desktop.png)

### 首页（手机 390px）

<img src="docs/screenshots/home-mobile.png" alt="首页移动端截图" width="390">

### 九大栏目总览

![九大栏目总览截图](docs/screenshots/sections-overview.png)

### 财务工具总览

![财务工具总览截图](docs/screenshots/tools-overview.png)

### 家庭资产负债表工具

![家庭资产负债表工具截图](docs/screenshots/balance-sheet-tool.png)

### 退休规划计算器（修改参数后实时重算）

![退休规划计算器截图](docs/screenshots/retirement-tool.png)

### 文章详情页（含目录、假设来源与免责声明）

![文章详情页截图](docs/screenshots/article-sample.png)

### 财富传承清单（移动端 390px）

<img src="docs/screenshots/legacy-checklist-mobile.png" alt="财富传承清单移动端截图" width="390">

### 响应式布局抽查

| 375px | 430px | 768px | 1024px |
| --- | --- | --- | --- |
| ![375px](docs/screenshots/responsive-home-375.png) | ![430px](docs/screenshots/responsive-home-430.png) | ![768px](docs/screenshots/responsive-home-768.png) | ![1024px](docs/screenshots/responsive-home-1024.png) |

## 内容结构

| # | 栏目 | 文章数 | 配套工具 |
| --- | --- | --- | --- |
| 01 | 家庭财务基础 | 6 | 家庭资产负债表、家庭现金流计算器 |
| 02 | 预算与消费 | 6 | 家庭预算规划器 |
| 03 | 应急储备 | 6 | 应急储备金计算器 |
| 04 | 子女教育 | 6 | 子女教育费用规划器 |
| 05 | 储蓄与投资 | 6 | 长期储蓄与复利计算器 |
| 06 | 养老规划 | 6 | 退休规划计算器 |
| 07 | 保险与保障 | 6 | 家庭财务健康检查 |
| 08 | 财富传承 | 6 | 财富传承清单 |
| 09 | 家庭案例 | 6 | 家庭财务健康检查、家庭资产负债表 |

- 共 54 篇原创文章，每篇正文约 860–1600 字，含小标题、列表、表格或提示框；文末统一列出**关键假设、参考来源、更新日期与免责声明**。
- 6 篇「家庭案例」均为基于常见家庭结构编写的合成示例（已匿名化并在文中说明），展示具体计算过程与取舍逻辑。
- 每篇文章均声明“不构成投资、税务、法律或保险建议”；涉及继承、信托、保险、养老金的内容注明适用地区（以中国大陆现行规则为背景），并提示香港、澳门、台湾及境外规则不同、跨境事项需咨询当地持牌专业人士。

## 9 个财务工具

所有工具均为表单输入 + 实时计算 + 结果面板，具备字段级校验、边界处理、LocalStorage 保存与清除、公式/假设/隐私说明。输入只包含金额、比例、年龄、年限、单选项与勾选项，**不收集姓名、电话、邮箱、身份证号、银行账号等敏感信息**。

| 工具 | 路径 | 核心逻辑 |
| --- | --- | --- |
| 家庭资产负债表 | `/tools/balance-sheet/` | 净资产 = 总资产 − 总负债；资产负债率；可变现资产/必要支出月数 |
| 家庭现金流计算器 | `/tools/cash-flow/` | 月结余、年度结余、储蓄率；负现金流红色预警；收入为 0 边界 |
| 家庭预算规划器 | `/tools/budget-planner/` | 对照 50/30/20 给出建议金额、差额、未分配/超支提示 |
| 应急储备金计算器 | `/tools/emergency-fund/` | 目标 = 月必要支出 × 保障月数；缺口、覆盖月数、预计达标年月 |
| 子女教育费用规划器 | `/tools/education-planner/` | 费用按通胀增长、按收益率折现、缺口年金 PMT；0 收益/0 通胀边界 |
| 长期储蓄与复利计算器 | `/tools/compound-interest/` | 按月复利 + 定投年金终值；累计投入、假设收益、扣除通胀后购买力 |
| 退休规划计算器 | `/tools/retirement-planner/` | 支出法：退休前积累终值、退休后实际收益率折现需求、缺口与追加储蓄 |
| 家庭财务健康检查 | `/tools/financial-health/` | 8 维等权评分（0–100）、环形进度、分项改进建议；未答完校验 |
| 财富传承清单 | `/tools/legacy-checklist/` | 4 组 18 项清单，实时进度、自动保存、清除；无任何文本输入框 |

LocalStorage 键名统一为 `fwg:v1:<tool-slug>`（如 `fwg:v1:balance-sheet`），点击“清空并重置”会删除对应键并恢复默认值。浏览器禁用本地存储时仍可计算，但不保留记录。

## 技术与设计

- **零运行时依赖**：`scripts/build.mjs` 将 Markdown 内容与配置生成为静态 HTML、sitemap、robots 与 404 页面；无前端框架、无外部字体、无 CDN、无统计脚本。
- **子路径部署**：站内链接与资源全部按页面深度使用相对路径，适配 GitHub Pages 项目页 `/family-wealth-guide/`；404 页使用站点绝对基路径，任意深层错误地址都能正常加载样式与导航。
- **SEO**：每页独立 `title`、`description`、`canonical`、Open Graph/Twitter 卡片，文章/栏目/工具/首页输出可解析的 JSON-LD 结构化数据，`sitemap.xml` 含 79 个页面，`robots.txt` 指向 sitemap。
- **视觉与图片**：全部插画为 `assets/images/*.svg` 原创矢量图，`og-cover.png` 由本地页面渲染；页面不引用任何远程图片 URL，详见 [IMAGE_SOURCES.md](IMAGE_SOURCES.md)。
- **响应式**：移动优先 CSS，覆盖 375 / 390 / 430 / 768 / 1024 / 1440px 视口；含移动端折叠导航、可横向滚动表格、防溢出公式块、打印样式与减少动效偏好支持。

## 本地运行

需要 Node.js 18+（开发环境使用 Node 22）。

```bash
# 1. 安装开发依赖（仅用于本地截图/浏览器验收；构建与部署不需要依赖）
npm install

# 2. 生成静态站点到 dist/
npm run build

# 3. 启动本地预览：模拟 GitHub Pages 子路径
npm run serve
# 打开 http://127.0.0.1:4173/family-wealth-guide/

# 4. 静态验收（链接、资源、SEO、内容、图片、隐私、部署配置）
npm run check

# 5. 浏览器端验收（Playwright：全站加载、控制台、响应式、9 个工具、LocalStorage、404）
npm run verify

# 6. 重新生成 OG 图与 README 截图（需要先 build）
npm run screenshots
```

`verify` 会自动启动本地子路径服务器并遍历全部 80 个页面，报告写入 `docs/acceptance/verify-report.json`。

## 项目结构

```text
family-wealth-guide/
├─ assets/
│  ├─ css/style.css          # 设计系统与响应式样式
│  ├─ js/main.js             # 移动导航、文章筛选、目录高亮
│  ├─ js/tools.js            # 9 个工具的校验、公式、存储逻辑
│  └─ images/                # 本地 SVG 插画、logo、favicon 与 og-cover.png
├─ content/articles/         # 9 个栏目的 Markdown 内容（每文件 6 篇，===ARTICLE=== 分隔）
├─ scripts/
│  ├─ config.mjs             # 站点、栏目、工具、首页配置
│  ├─ render.mjs             # Markdown 渲染、布局、图标、JSON-LD
│  ├─ tool-views.mjs         # 9 个工具的表单/结果/方法说明模板
│  ├─ make-assets.mjs        # 生成原创 SVG 插画
│  ├─ build.mjs              # 静态站点生成（dist/）
│  ├─ check.mjs              # 静态验收
│  ├─ serve.mjs              # 子路径本地服务器
│  ├─ verify.mjs             # Playwright 浏览器验收
│  └─ screenshots.mjs        # OG 图与 README 截图
├─ docs/screenshots/         # 真实网页截图
├─ docs/acceptance/          # 验收报告 JSON
├─ .github/workflows/deploy.yml
├─ IMAGE_SOURCES.md
├─ README.md
└─ LICENSE
```

内容源文件格式：每个栏目一个 `content/articles/<section>.md`，内含 6 篇文章，以单独一行 `===ARTICLE===` 分隔；每篇以 frontmatter 提供 `slug/title/summary/order/published/tags/assumptions/sources`。构建时会校验文章数量、重复 slug/标题/正文、最小字数、摘要与小标题数量。

## 部署

`.github/workflows/deploy.yml` 在 push 到 `main` 时执行：

1. `node scripts/build.mjs` 生成 `dist/`
2. `node scripts/check.mjs` 执行静态验收，失败则阻止部署
3. `actions/configure-pages` → `actions/upload-pages-artifact`（上传 `dist`）→ `actions/deploy-pages`

无需开启 Jekyll 以外的构建配置，`dist/.nojekyll` 已随构建生成。推送到 `main` 即触发 Pages 部署（仓库 Settings → Pages 的 Source 需为 GitHub Actions）。

## 专业性与内容原则

- **不承诺收益**：全站不使用未加否定的“保证收益”“稳赚不赔”“保本高收益”等表述；涉及收益率、复利与退休缺口的数值均为明示假设下的数学推演，并注明“历史收益不代表未来表现”。
- **不混用地区规则**：继承、遗嘱、信托、保险与养老金内容以中国大陆现行规则为背景，并与香港、澳门、台湾及境外规则明确区分；跨境事项提示分别咨询相关法域专业人士。
- **工具边界清晰**：遗产规划工具不宣称单一工具万能；4% 规则说明其美国历史研究来源与局限；个人养老金税优说明适用条件与流动性代价；家族信托门槛引用监管口径并提示以现行规定为准。
- **透明假设与来源**：每篇文章附“假设与资料来源”，每个工具附“计算方法 / 重要假设与局限 / 输入校验与边界条件 / 隐私与本地存储”。
- **专业咨询提醒**：全站页脚、文章、工具与案例均提示不构成投资、税务、法律或保险建议，具体决策请咨询当地持牌专业人士。

## 免责声明

本站内容为面向普通家庭的一般性财务教育与信息整理，不构成投资、税务、法律或保险建议，也不承诺任何收益。不同国家与地区的法律、税务和监管规则差异较大，具体决策请咨询当地持牌专业人士。详见站内[免责声明](https://steque.github.io/family-wealth-guide/disclaimer/)与[隐私说明](https://steque.github.io/family-wealth-guide/privacy/)。

## 许可

- 代码与构建脚本：[MIT License](LICENSE)
- 插画与截图：CC BY 4.0（署名：Family Wealth Guide），详见 [IMAGE_SOURCES.md](IMAGE_SOURCES.md)
