import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SITE, SECTIONS, TOOLS, HOME } from "./config.mjs";
import { esc, icon, renderMarkdown, formatDate, jsonLdScript, layout } from "./render.mjs";
import { TOOL_VIEWS } from "./tool-views.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");
const CONTENT_DIR = path.join(ROOT, "content", "articles");
const ARTICLES_PER_SECTION = 6;
const MIN_CHARS = 650;

const written = [];
function emit(rel, content) {
  const p = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content, "utf8");
  written.push(rel);
}

/* ------------------------------------------------------------------ */
/* 解析文章（每个栏目一个 .md，内含 6 篇，以 ===ARTICLE=== 分隔）        */
/* ------------------------------------------------------------------ */
function parseFrontmatter(block) {
  const m = block.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) throw new Error("文章缺少 frontmatter");
  const data = {};
  const lines = m[1].split(/\r?\n/);
  let currentKey = null;
  let blockBuf = [];
  const flushBlock = () => {
    if (currentKey && blockBuf.length) data[currentKey] = blockBuf.join("\n").trim();
    blockBuf = [];
  };
  for (const line of lines) {
    if (/^\s+/.test(line) && currentKey) {
      blockBuf.push(line.trim());
      continue;
    }
    flushBlock();
    const kv = line.match(/^([A-Za-z_]+):\s*(.*)$/);
    if (!kv) continue;
    const [, key, raw] = kv;
    if (raw === "|" || raw === ">" || raw === "") {
      currentKey = key;
      data[key] = "";
    } else if (raw.startsWith("[") && raw.endsWith("]")) {
      data[key] = raw.slice(1, -1).split(",").map((s) => s.trim()).filter(Boolean);
      currentKey = null;
    } else {
      data[key] = raw.replace(/^["']|["']$/g, "");
      currentKey = null;
    }
  }
  flushBlock();
  return { data, body: m[2].trim() };
}

const sectionBySlug = Object.fromEntries(SECTIONS.map((s) => [s.slug, s]));
const toolBySlug = Object.fromEntries(TOOLS.map((t) => [t.slug, t]));

if (!fs.existsSync(CONTENT_DIR)) throw new Error("缺少 content/articles 目录");
const contentFiles = fs.readdirSync(CONTENT_DIR).filter((f) => f.endsWith(".md"));
const articles = [];
for (const file of contentFiles) {
  const sectionSlug = file.replace(/\.md$/, "");
  const sec = sectionBySlug[sectionSlug];
  if (!sec) throw new Error(`内容文件 ${file} 不对应任何栏目`);
  const raw = fs.readFileSync(path.join(CONTENT_DIR, file), "utf8");
  const chunks = raw
    .split(/^===ARTICLE===\s*$/m)
    .map((c) => c.trim())
    .filter(Boolean);
  if (chunks.length !== ARTICLES_PER_SECTION) {
    throw new Error(`栏目 ${sectionSlug} 应有 ${ARTICLES_PER_SECTION} 篇文章，实际为 ${chunks.length}`);
  }
  for (const chunk of chunks) {
    const { data, body } = parseFrontmatter(chunk);
    const required = ["slug", "title", "summary", "order", "published", "tags", "assumptions", "sources"];
    for (const key of required) {
      if (data[key] === undefined || data[key] === "" || (Array.isArray(data[key]) && !data[key].length)) {
        throw new Error(`${file} 的文章 ${data.slug || "?"} 缺少字段 ${key}`);
      }
    }
    const parsed = renderMarkdown(body);
    const chars = body.replace(/\s+/g, "").length;
    articles.push({
      ...data,
      order: Number(data.order),
      tags: Array.isArray(data.tags) ? data.tags : String(data.tags).split(",").map((s) => s.trim()).filter(Boolean),
      section: sectionSlug,
      sec,
      body,
      html: parsed.html,
      toc: parsed.toc,
      chars,
      readMin: Math.max(1, Math.ceil(chars / 400)),
      url: `articles/${data.slug}/`,
    });
  }
}

// 校验
const slugSet = new Set();
const titleSet = new Set();
const bodySet = new Set();
for (const a of articles) {
  if (slugSet.has(a.slug)) throw new Error(`文章 slug 重复：${a.slug}`);
  slugSet.add(a.slug);
  if (titleSet.has(a.title)) throw new Error(`文章标题重复：${a.title}`);
  titleSet.add(a.title);
  const norm = a.body.replace(/\s+/g, "");
  if (bodySet.has(norm)) throw new Error(`文章正文重复：${a.slug}`);
  bodySet.add(norm);
  if (a.chars < MIN_CHARS) throw new Error(`文章 ${a.slug} 正文仅 ${a.chars} 字，低于 ${MIN_CHARS} 字下限`);
  if (!a.summary || a.summary.length < 20) throw new Error(`文章 ${a.slug} 摘要过短`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(a.published)) throw new Error(`文章 ${a.slug} 发布日期格式错误`);
  if (a.toc.length < 2) throw new Error(`文章 ${a.slug} 缺少小标题结构`);
}
for (const s of SECTIONS) {
  const list = articles.filter((a) => a.section === s.slug);
  if (list.length !== ARTICLES_PER_SECTION) throw new Error(`栏目 ${s.slug} 文章数量不足`);
  const orders = list.map((a) => a.order).sort((x, y) => x - y);
  if (new Set(orders).size !== ARTICLES_PER_SECTION) throw new Error(`栏目 ${s.slug} 的 order 有重复`);
  for (const t of s.toolSlugs) {
    if (!toolBySlug[t]) throw new Error(`栏目 ${s.slug} 引用了不存在的工具 ${t}`);
    if (!fs.existsSync(path.join(ROOT, "assets", "images", s.cover))) throw new Error(`栏目封面不存在：${s.cover}`);
  }
  for (const t of TOOLS) {
    if (!TOOL_VIEWS[t.slug]) throw new Error(`缺少工具视图：${t.slug}`);
  }
}
if (articles.length !== SECTIONS.length * ARTICLES_PER_SECTION) throw new Error(`文章总数异常：${articles.length}`);

const articleBySlug = Object.fromEntries(articles.map((a) => [a.slug, a]));
for (const s of SECTIONS) {
  const list = articles.filter((a) => a.section === s.slug).sort((a, b) => a.order - b.order);
  s.articles = list;
}
for (const t of TOOLS) {
  t.articleList = articles.filter((a) => t.sections.includes(a.section)).sort((a, b) => a.order - b.order);
  t.related = t.articleList.slice(0, 3);
}
for (const slug of HOME.featured) {
  if (!articleBySlug[slug]) throw new Error(`首页精选引用了不存在的文章：${slug}`);
}

/* ------------------------------------------------------------------ */
/* 通用组件                                                            */
/* ------------------------------------------------------------------ */
function crumbs(items) {
  return `<nav class="breadcrumb" aria-label="面包屑导航">${items
    .map((it, i) => (i === items.length - 1 ? `<span aria-current="page">${esc(it.name)}</span>` : `<a href="${it.href}">${esc(it.name)}</a><span aria-hidden="true">/</span>`))
    .join("")}</nav>`;
}

function crumbsJson(items, depth) {
  const urlOf = (p) => SITE.url + (p || "");
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => {
      const raw = it.path || "";
      // 面包屑内部链接带相对前缀，这里统一换算为绝对 URL
      const clean = raw.replace(/^(\.\.\/)+|^\.\//, "");
      return { "@type": "ListItem", position: i + 1, name: it.name, item: urlOf(clean) };
    }),
  };
}

function tagsHtml(tags) {
  return tags.map((t) => `<span class="pill pill-gold">${esc(t)}</span>`).join(" ");
}

function articleCard(a, prefix) {
  return `<a class="card article-card" href="${prefix}${a.url}">
  <img class="cover" src="${prefix}assets/images/${a.sec.cover}" alt="${esc(a.sec.name)}栏目封面插画" width="1200" height="675" loading="lazy">
  <div class="card-body">
    <span class="pill">${esc(a.sec.name)}</span>
    <h3 style="margin-top:12px">${esc(a.title)}</h3>
    <p>${esc(a.summary)}</p>
    <div class="card-meta"><span>${formatDate(a.published)}</span><span class="dot"></span><span>约 ${a.readMin} 分钟读完</span></div>
    <span class="link-arrow read">阅读全文 ${icon("arrow")}</span>
  </div>
</a>`;
}

function sectionCard(s, prefix, index) {
  return `<a class="card section-card" href="${prefix}sections/${s.slug}/">
  <img class="cover" src="${prefix}assets/images/${s.cover}" alt="${esc(s.name)}栏目封面插画" width="1200" height="675" loading="lazy">
  <div class="card-body">
    <span class="eyebrow">栏目 ${String(index + 1).padStart(2, "0")}</span>
    <h3 style="margin:10px 0 8px">${esc(s.name)}</h3>
    <p>${esc(s.tagline)}。${esc(s.description)}</p>
    <div class="card-foot"><span>${s.articles.length} 篇原创文章</span><span class="link-arrow">进入栏目 ${icon("arrow")}</span></div>
  </div>
</a>`;
}

function toolCard(t, prefix) {
  return `<a class="card tool-card" href="${prefix}tools/${t.slug}/">
  <span class="tool-icon">${icon(t.icon)}</span>
  <span>
    <h3>${esc(t.name)}</h3>
    <p>${esc(t.tagline)}</p>
    <span class="link-arrow">打开工具 ${icon("arrow")}</span>
  </span>
</a>`;
}

function articleRow(a, prefix) {
  return `<a class="card article-row" href="${prefix}${a.url}">
  <img src="${prefix}assets/images/${a.sec.cover}" alt="${esc(a.sec.name)}封面插画" width="1200" height="675" loading="lazy">
  <span>
    <h3>${esc(a.title)}</h3>
    <p>${esc(a.summary)}</p>
    <span class="card-meta"><span>${formatDate(a.published)}</span><span class="dot"></span><span>约 ${a.readMin} 分钟读完</span><span class="dot"></span><span>${esc(a.tags[0])}</span></span>
  </span>
</a>`;
}

function relatedToolsBlock(tools, prefix) {
  return `<div class="side-card">
  <h2>${tools.length > 1 ? "相关工具" : "配套工具"}</h2>
  <ul class="side-list">
    ${tools
      .map(
        (t) => `<li><a href="${prefix}tools/${t.slug}/"><span class="tool-icon" style="width:32px;height:32px;border-radius:9px">${icon(t.icon)}</span><span><strong style="display:block;color:var(--green);font-size:14px">${esc(t.shortName)}</strong><span style="font-size:12.5px;color:var(--muted)">${esc(t.tagline)}</span></span></a></li>`
      )
      .join("")}
  </ul>
</div>`;
}

/* ------------------------------------------------------------------ */
/* 1. 首页                                                             */
/* ------------------------------------------------------------------ */
const prefixHome = "./";
const homeJson = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: SITE.name,
      alternateName: SITE.enName,
      url: SITE.url,
      description: SITE.description,
      inLanguage: "zh-CN",
    },
    {
      "@type": "Organization",
      name: SITE.name,
      url: SITE.url,
      logo: SITE.url + "assets/images/logo-mark.svg",
    },
  ],
};

const homeMain = `
<section class="hero">
  <div class="container hero-grid">
    <div>
      <span class="eyebrow">普通家庭的长期财务规划指南</span>
      <h1>把家庭的财务安排，<br><em>讲清楚、算明白</em>、<span class="nowrap">做得到</span></h1>
      <p class="lead">从一张家庭资产负债表开始，到应急储备、教育金、养老与传承。九个栏目、五十四篇原创长文与九个本地计算工具，帮普通家庭建立不依赖运气的财务秩序。</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="${prefixHome}tools/balance-sheet/">从资产负债表开始 ${icon("arrow")}</a>
        <a class="btn btn-outline" href="${prefixHome}sections/">浏览九大栏目</a>
      </div>
      <div class="hero-stats">
        ${HOME.heroStats.map((s) => `<div class="hero-stat"><strong>${esc(s.value)}</strong><span>${esc(s.label)}</span></div>`).join("")}
      </div>
    </div>
    <div class="hero-art">
      <img src="${prefixHome}assets/images/hero-illustration.svg" alt="家庭财务规划插画：房子、家人、增长图表与储蓄硬币" width="680" height="560" fetchpriority="high">
      <div class="hero-note">${icon("shield")}<span><strong>不承诺收益</strong>不推荐产品，只讲原理、假设与风险。</span></div>
    </div>
  </div>
</section>

<section class="section section-tight">
  <div class="container">
    <div class="section-head">
      <div>
        <span class="eyebrow">三步走的规划顺序</span>
        <h2>先把顺序做对，再谈收益</h2>
        <p>财务规划不是找一只“好产品”，而是按顺序处理现金流、风险与长期目标。</p>
      </div>
    </div>
    <div class="pathway">
      ${HOME.pathway
        .map(
          (p) => `<div class="pathway-step">
        <span class="num">STEP ${esc(p.step)}</span>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.text)}</p>
        <a class="link-arrow" href="${prefixHome}${p.href}">${esc(p.linkText)} ${icon("arrow")}</a>
      </div>`
        )
        .join("")}
    </div>
  </div>
</section>

<section class="section section-alt" id="sections">
  <div class="container">
    <div class="section-head">
      <div>
        <span class="eyebrow">九大栏目</span>
        <h2>覆盖家庭财务的完整周期</h2>
        <p>每个栏目 6 篇原创长文，从基础概念到具体方法，逐步建立可执行的判断框架。</p>
      </div>
      <a class="btn btn-outline btn-sm" href="${prefixHome}sections/">查看全部栏目</a>
    </div>
    <div class="grid grid-3">
      ${SECTIONS.map((s, i) => sectionCard(s, prefixHome, i)).join("")}
    </div>
  </div>
</section>

<section class="section" id="tools">
  <div class="container">
    <div class="section-head">
      <div>
        <span class="eyebrow">财务工具</span>
        <h2>用得上、算得清的计算器</h2>
        <p>九个工具全部在浏览器本地运行，数据只保存在你的设备上，不上传、不登录、不收集个人身份信息。</p>
      </div>
      <a class="btn btn-outline btn-sm" href="${prefixHome}tools/">查看全部工具</a>
    </div>
    <div class="grid grid-3">
      ${TOOLS.map((t) => toolCard(t, prefixHome)).join("")}
    </div>
  </div>
</section>

<section class="section section-alt">
  <div class="container">
    <div class="section-head">
      <div>
        <span class="eyebrow">精选阅读</span>
        <h2>从这六篇文章开始</h2>
        <p>理解家庭财务报表、应急金、教育金、复利、退休缺口与普通家庭的实践路径。</p>
      </div>
      <a class="btn btn-outline btn-sm" href="${prefixHome}articles/">全部 54 篇文章</a>
    </div>
    <div class="grid grid-3">
      ${HOME.featured.map((slug) => articleCard(articleBySlug[slug], prefixHome)).join("")}
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head">
      <div>
        <span class="eyebrow">家庭实践案例</span>
        <h2>普通家庭是怎么算这笔账的</h2>
        <p>六个综合案例覆盖三口之家、房贷压力、自由职业、二孩教育、中年启动养老与三代同堂，均注明假设，仅作方法演示。</p>
      </div>
      <a class="btn btn-outline btn-sm" href="${prefixHome}sections/cases/">查看全部案例</a>
    </div>
    <div class="grid grid-2">
      ${sectionBySlug.cases.articles
        .slice(0, 4)
        .map((a) => articleCard(a, prefixHome))
        .join("")}
    </div>
  </div>
</section>

<section class="section section-dark">
  <div class="container">
    <div class="section-head">
      <div>
        <span class="eyebrow" style="color:#e2b264">我们的原则</span>
        <h2>克制、透明、尊重差异</h2>
        <p>家庭财务决策影响深远，我们宁愿把不确定性说清楚，也不给出听起来痛快却站不住脚的结论。</p>
      </div>
      <a class="btn btn-gold btn-sm" href="${prefixHome}about/">了解编辑原则</a>
    </div>
    <div class="grid grid-3">
      ${HOME.principles
        .map((p, i) => `<article class="principle">${icon(i === 0 ? "shield" : i === 1 ? "users" : "document")}<h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></article>`)
        .join("")}
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="cta-band">
      <div>
        <h2>先算清家底，再安排未来</h2>
        <p>打开家庭资产负债表，用十分钟完成第一次家庭财务盘点；或阅读财务基础栏目，理解每个数字背后的含义。</p>
      </div>
      <div class="hero-actions" style="margin-top:0">
        <a class="btn btn-gold" href="${prefixHome}tools/balance-sheet/">开始盘点 ${icon("arrow")}</a>
        <a class="btn btn-outline" href="${prefixHome}sections/money-basics/">阅读财务基础</a>
      </div>
    </div>
    <p class="muted" style="font-size:13px;line-height:1.8;margin-top:22px">${esc(SITE.disclaimer)}</p>
  </div>
</section>`;

emit(
  "index.html",
  layout({
    title: "",
    description: SITE.description,
    pagePath: "",
    depth: 0,
    active: "home",
    main: homeMain,
    jsonLd: homeJson,
  })
);

/* ------------------------------------------------------------------ */
/* 2. 栏目总览                                                         */
/* ------------------------------------------------------------------ */
emit(
  "sections/index.html",
  layout({
    title: "九大栏目",
    description: "家庭财富指南九大栏目总览：家庭财务基础、预算与消费、应急储备、子女教育、储蓄与投资、养老规划、保险与保障、财富传承与家庭案例。",
    pagePath: "sections/",
    depth: 1,
    active: "sections",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "九大栏目",
      url: SITE.url + "sections/",
      inLanguage: "zh-CN",
    },
    main: `
<div class="page-hero">
  <div class="container">
    ${crumbs([{ name: "首页", href: "../" }, { name: "九大栏目" }])}
    <span class="eyebrow">全部栏目</span>
    <h1>九大栏目，54 篇原创长文</h1>
    <p class="lead">按家庭财务的自然顺序编排：先看清现状、建立缓冲，再规划教育、养老与传承。每个栏目都配有可直接使用的本地工具。</p>
  </div>
</div>
<section class="section section-tight">
  <div class="container">
    <div class="grid grid-3">${SECTIONS.map((s, i) => sectionCard(s, "../", i)).join("")}</div>
  </div>
</section>`,
  })
);

/* ------------------------------------------------------------------ */
/* 3. 栏目详情页                                                       */
/* ------------------------------------------------------------------ */
SECTIONS.forEach((s, idx) => {
  const prefix = "../../";
  const tools = s.toolSlugs.map((t) => toolBySlug[t]);
  const crumbsItems = [
    { name: "首页", href: prefix, path: "" },
    { name: "九大栏目", href: prefix + "sections/", path: "sections/" },
    { name: s.name, path: "sections/" + s.slug + "/" },
  ];
  const main = `
<div class="page-hero">
  <div class="container">
    ${crumbs([
      { name: "首页", href: prefix },
      { name: "九大栏目", href: prefix + "sections/" },
      { name: s.name },
    ])}
    <span class="eyebrow">栏目 ${String(idx + 1).padStart(2, "0")} · ${esc(s.en)}</span>
    <h1>${esc(s.name)}</h1>
    <p class="lead">${esc(s.tagline)}。${esc(s.description)}</p>
  </div>
</div>
<section class="section section-tight">
  <div class="container section-layout">
    <div>
      <div class="section-head" style="margin-bottom:20px">
        <div>
          <h2 style="font-size:clamp(22px,2.6vw,30px)">本栏目文章（${s.articles.length} 篇）</h2>
          <p>按建议阅读顺序排列，每篇均包含关键假设、资料来源与专业咨询提醒。</p>
        </div>
      </div>
      <div class="article-list">
        ${s.articles.map((a) => articleRow(a, prefix)).join("")}
      </div>
      ${s.slug === "legacy" ? `<div class="callout callout-warn" style="margin-top:22px"><strong>地区提示：</strong>本栏目以中国大陆现行《民法典》等规则为背景介绍一般概念。香港、澳门、台湾及境外地区的继承、信托与税务规则不同，不能直接套用；跨境资产请分别咨询当地执业律师与税务师。</div>` : ""}
      ${s.slug === "insurance" ? `<div class="callout callout-info" style="margin-top:22px"><strong>说明：</strong>本栏目介绍保险的一般原理与常见险种分工，不推荐具体产品。不同地区与保险公司的条款、核保与监管规则存在差异，投保前请以保险合同条款及当地监管规定为准。</div>` : ""}
    </div>
    <aside class="sidebar">
      ${relatedToolsBlock(tools, prefix)}
      <div class="side-card">
        <h2>阅读建议</h2>
        <p>先读本栏目第 1–2 篇建立概念，再打开配套工具填入自己家庭的数字。工具结果只是估算，请结合假设与自身情况判断。</p>
      </div>
      <div class="side-card">
        <h2>其他栏目</h2>
        <ul class="side-list">
          ${SECTIONS.filter((x) => x.slug !== s.slug)
            .slice(0, 4)
            .map((x) => `<li><a href="${prefix}sections/${x.slug}/">${esc(x.name)}<span class="muted" style="margin-left:auto;font-size:12px">${x.articles.length} 篇</span></a></li>`)
            .join("")}
        </ul>
      </div>
    </aside>
  </div>
</section>`;
  emit(
    `sections/${s.slug}/index.html`,
    layout({
      title: s.name,
      description: `${s.tagline}。${s.description}`,
      pagePath: `sections/${s.slug}/`,
      depth: 2,
      active: "sections",
      main,
      jsonLd: {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "CollectionPage",
            name: s.name,
            description: s.description,
            url: SITE.url + `sections/${s.slug}/`,
            inLanguage: "zh-CN",
            hasPart: s.articles.map((a) => ({ "@type": "Article", headline: a.title, url: SITE.url + a.url })),
          },
          crumbsJson(crumbsItems, 2),
        ],
      },
    })
  );
});

/* ------------------------------------------------------------------ */
/* 4. 全部文章页                                                       */
/* ------------------------------------------------------------------ */
emit(
  "articles/index.html",
  layout({
    title: "全部文章",
    description: "家庭财富指南全部 54 篇原创文章总览，按九大栏目分类，可按栏目筛选。",
    pagePath: "articles/",
    depth: 1,
    active: "articles",
    main: `
<div class="page-hero">
  <div class="container">
    ${crumbs([{ name: "首页", href: "../" }, { name: "全部文章" }])}
    <span class="eyebrow">文章总览</span>
    <h1>全部 54 篇原创文章</h1>
    <p class="lead">覆盖家庭财务基础、预算、应急、教育、投资、养老、保险、传承与案例。每个栏目 6 篇，均有独立内容、关键假设与来源说明。</p>
  </div>
</div>
<section class="section section-tight">
  <div class="container">
    <div class="filter-bar" role="group" aria-label="按栏目筛选文章">
      <button class="filter-btn is-active" type="button" data-filter="all" aria-pressed="true">全部</button>
      ${SECTIONS.map((s) => `<button class="filter-btn" type="button" data-filter="${s.slug}" aria-pressed="false">${esc(s.name)}</button>`).join("")}
    </div>
    <p class="muted" id="filterResultCount" style="font-size:14px;margin-bottom:22px">共 ${articles.length} 篇原创文章</p>
    <div class="all-groups">
      ${SECTIONS.map(
        (s) => `<section class="article-group" data-group="${s.slug}" data-count="${s.articles.length}">
        <h2>${esc(s.name)} <small>${esc(s.tagline)} · ${s.articles.length} 篇</small></h2>
        <div class="mini-list">
          ${s.articles
            .map(
              (a) => `<a href="../${a.url}"><span class="n">${String(a.order).padStart(2, "0")}</span><span>${esc(a.title)}</span></a>`
            )
            .join("")}
        </div>
      </section>`
      ).join("")}
    </div>
  </div>
</section>`,
  })
);

/* ------------------------------------------------------------------ */
/* 5. 文章详情页                                                       */
/* ------------------------------------------------------------------ */
for (const a of articles) {
  const prefix = "../../";
  const siblings = a.sec.articles;
  const pos = siblings.indexOf(a);
  const prev = pos > 0 ? siblings[pos - 1] : null;
  const next = pos < siblings.length - 1 ? siblings[pos + 1] : null;
  const related = siblings.filter((x) => x.slug !== a.slug).slice(0, 3);
  const tools = a.sec.toolSlugs.map((t) => toolBySlug[t]);
  const crumbsItems = [
    { name: "首页", path: "" },
    { name: "九大栏目", path: "sections/" },
    { name: a.sec.name, path: `sections/${a.sec.slug}/` },
    { name: a.title, path: a.url },
  ];
  const tocHtml = a.toc.length
    ? `<aside class="article-toc" aria-label="本文目录"><h2>本文目录</h2><ol>${a.toc
        .map((t) => `<li class="${t.level === 3 ? "toc-h3" : ""}"><a href="#${t.id}">${esc(t.text)}</a></li>`)
        .join("")}</ol></aside>`
    : "";

  const main = `
<header class="article-header">
  <div class="container">
    ${crumbs([
      { name: "首页", href: prefix },
      { name: a.sec.name, href: prefix + `sections/${a.sec.slug}/` },
      { name: a.title },
    ])}
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px">${tagsHtml(a.tags)}</div>
    <h1>${esc(a.title)}</h1>
    <p class="lead">${esc(a.summary)}</p>
    <div class="article-meta">
      <span>${icon("users")} ${esc(SITE.author)}</span>
      <span>${icon("clock")} 约 ${a.readMin} 分钟读完</span>
      <span>${icon("document")} 正文约 ${a.chars} 字</span>
      <span>${icon("tag")} ${esc(a.sec.name)}</span>
      <span>${icon("clock")} 发布：${formatDate(a.published)}${a.updated ? ` · 更新：${formatDate(a.updated)}` : ""}</span>
    </div>
    <figure class="article-banner">
      <img src="${prefix}assets/images/${a.sec.cover}" alt="${esc(a.sec.name)}栏目主题插画" width="1200" height="675">
    </figure>
  </div>
</header>
<div class="container article-layout">
  <article class="article-body">
    ${a.html}
    <aside class="assumption-box" aria-label="假设与资料来源">
      <h2>假设与资料来源</h2>
      <p><span class="label">关键假设：</span>${esc(a.assumptions)}</p>
      <p><span class="label">参考来源：</span>${esc(a.sources)}</p>
      <p>本文最后更新于 ${formatDate(a.updated || a.published)}。文中数值为基于上述假设的示例或估算，不构成对未来结果的保证。</p>
    </aside>
    <div class="article-disclaimer"><strong>免责声明：</strong>${esc(SITE.disclaimer)} 本文内容为一般性教育信息，不能替代针对你个人或家庭情况的专业意见。${a.sec.slug === "legacy" ? "涉及继承、遗嘱、信托的内容以中国大陆法律为背景，其他地区规则不同，请以当地法律为准。" : ""}${a.sec.slug === "retirement" ? "养老金与个人养老金政策可能调整，请以当地主管部门最新规定为准。" : ""}${a.sec.slug === "insurance" ? "保险责任、免责与理赔以保险合同条款及当地监管规定为准。" : ""}</div>
    <nav class="article-nav" aria-label="同栏目上一篇与下一篇">
      ${prev ? `<a href="${prefix}${prev.url}"><small>上一篇 · ${esc(a.sec.name)}</small><strong>${esc(prev.title)}</strong></a>` : `<a href="${prefix}sections/${a.sec.slug}/"><small>返回栏目</small><strong>${esc(a.sec.name)}</strong></a>`}
      ${next ? `<a class="next" href="${prefix}${next.url}"><small>下一篇 · ${esc(a.sec.name)}</small><strong>${esc(next.title)}</strong></a>` : `<a class="next" href="${prefix}articles/"><small>继续阅读</small><strong>查看全部 54 篇文章</strong></a>`}
    </nav>
  </article>
  ${tocHtml}
</div>
<section class="section section-alt">
  <div class="container">
    <div class="section-head">
      <div>
        <span class="eyebrow">延伸阅读</span>
        <h2>同栏目文章</h2>
      </div>
      <a class="btn btn-outline btn-sm" href="${prefix}sections/${a.sec.slug}/">返回${esc(a.sec.name)}栏目</a>
    </div>
    <div class="related-grid">${related.map((r) => articleCard(r, prefix)).join("")}</div>
    <div style="margin-top:26px">${relatedToolsBlock(tools, prefix)}</div>
  </div>
</section>`;

  emit(
    a.url + "index.html",
    layout({
      title: a.title,
      description: a.summary,
      pagePath: a.url,
      depth: 2,
      active: "articles",
      ogType: "article",
      main,
      jsonLd: {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Article",
            headline: a.title,
            description: a.summary,
            datePublished: a.published + "T08:00:00+08:00",
            dateModified: (a.updated || a.published) + "T08:00:00+08:00",
            author: { "@type": "Organization", name: SITE.author },
            publisher: { "@type": "Organization", name: SITE.name, logo: { "@type": "ImageObject", url: SITE.url + "assets/images/logo-mark.svg" } },
            mainEntityOfPage: SITE.url + a.url,
            image: SITE.url + "assets/images/" + a.sec.cover,
            articleSection: a.sec.name,
            keywords: a.tags.join(","),
            inLanguage: "zh-CN",
            wordCount: a.chars,
          },
          crumbsJson(crumbsItems, 2),
        ],
      },
    })
  );
}

/* ------------------------------------------------------------------ */
/* 6. 工具总览与工具页                                                 */
/* ------------------------------------------------------------------ */
emit(
  "tools/index.html",
  layout({
    title: "财务工具",
    description: "家庭财富指南九个本地财务计算工具：资产负债表、现金流、预算规划、应急储备金、教育金、复利、退休规划、财务健康检查与财富传承清单。",
    pagePath: "tools/",
    depth: 1,
    active: "tools",
    main: `
<div class="page-hero">
  <div class="container">
    ${crumbs([{ name: "首页", href: "../" }, { name: "财务工具" }])}
    <span class="eyebrow">财务工具</span>
    <h1>九个工具，算清家庭的每一步</h1>
    <p class="lead">所有工具无需注册、无需登录，输入只在你自己的浏览器里计算并保存在本机，不上传任何服务器。每个工具都附有计算公式、假设与边界说明。</p>
  </div>
</div>
<section class="section section-tight">
  <div class="container">
    <div class="grid grid-2">${TOOLS.map((t) => toolCard(t, "../")).join("")}</div>
    <div class="callout callout-info" style="margin-top:28px">${icon("lock")} <strong>隐私与安全：</strong>工具不会要求填写姓名、身份证号、银行卡号、手机号等敏感信息。数据保存在浏览器 localStorage 中，可随时在各工具页点击“清空并重置”删除。</div>
  </div>
</section>`,
  })
);

TOOLS.forEach((t) => {
  const prefix = "../../";
  const view = TOOL_VIEWS[t.slug];
  const submitLabel = t.slug === "financial-health" ? "生成健康评分并保存" : t.slug === "legacy-checklist" ? "保存进度" : "计算并保存";
  const main = `
<div class="page-hero">
  <div class="container">
    ${crumbs([
      { name: "首页", href: prefix },
      { name: "财务工具", href: prefix + "tools/" },
      { name: t.name },
    ])}
    <span class="eyebrow">财务工具</span>
    <h1>${esc(t.name)}</h1>
    <p class="lead">${esc(t.description)}</p>
    <div class="card-meta" style="margin-top:16px">
      <span class="pill">${icon("calculator")} 本地计算</span>
      <span class="pill pill-gold">${icon("lock")} 无需注册</span>
      <span class="pill pill-plain">数据仅保存在本机浏览器</span>
    </div>
  </div>
</div>
<div class="container">
  <div class="tool-layout">
    <section class="tool-panel" aria-labelledby="formTitle">
      <h2 id="formTitle">填写数据</h2>
      <p class="hint">以下为演示默认值，可直接替换为你家庭的数据；留空或输入负数会给出校验提示。</p>
      <form id="toolForm" novalidate>
        ${view.form}
        <div class="form-actions">
          <button class="btn btn-primary" type="submit">${esc(submitLabel)}</button>
          <button class="btn btn-outline" type="button" data-clear>清空并重置</button>
          <span class="saved-note" data-saved-note role="status" aria-live="polite"></span>
        </div>
        <p class="form-privacy">隐私说明：所有输入仅在你自己的浏览器中计算，点击保存后写入本机 localStorage（键名前缀 <code>fwg:v1:</code>），不会上传到任何服务器。本站不要求填写姓名、身份证号、银行账号等敏感信息。${t.slug === "legacy-checklist" ? "勾选会自动保存。" : ""}</p>
      </form>
    </section>
    <aside class="tool-results" aria-label="计算结果">
      ${view.result}
    </aside>
  </div>
</div>
${view.method}
<section class="section section-tight">
  <div class="container">
    <div class="section-head">
      <div>
        <span class="eyebrow">延伸阅读</span>
        <h2>配套文章</h2>
        <p>先理解方法与假设，再使用工具结果做判断。</p>
      </div>
    </div>
    <div class="grid grid-3">${t.related.map((a) => articleCard(a, prefix)).join("")}</div>
    <p class="muted" style="font-size:13px;line-height:1.8;margin-top:24px">${esc(SITE.disclaimer)}</p>
  </div>
</section>`;
  emit(
    `tools/${t.slug}/index.html`,
    layout({
      title: t.name,
      description: t.description,
      pagePath: `tools/${t.slug}/`,
      depth: 2,
      active: "tools",
      bodyAttrs: `data-tool="${t.slug}"`,
      headExtra: `<script src="${prefix}assets/js/tools.js" defer></script>`,
      main,
      jsonLd: {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebApplication",
            name: t.name,
            description: t.description,
            url: SITE.url + `tools/${t.slug}/`,
            applicationCategory: "FinanceApplication",
            operatingSystem: "Any",
            browserRequirements: "需要启用 JavaScript 的现代浏览器",
            offers: { "@type": "Offer", price: "0", priceCurrency: "CNY" },
            inLanguage: "zh-CN",
          },
          crumbsJson(
            [
              { name: "首页", path: "" },
              { name: "财务工具", path: "tools/" },
              { name: t.name, path: `tools/${t.slug}/` },
            ],
            2
          ),
        ],
      },
    })
  );
});

/* ------------------------------------------------------------------ */
/* 7. 关于 / 隐私 / 免责                                               */
/* ------------------------------------------------------------------ */
emit(
  "about/index.html",
  layout({
    title: "关于本站",
    description: "家庭财富指南的定位、编辑原则、内容方法、数据来源与假设说明，以及我们不做什么。",
    pagePath: "about/",
    depth: 1,
    active: "about",
    main: `
<div class="page-hero">
  <div class="container">
    ${crumbs([{ name: "首页", href: "../" }, { name: "关于本站" }])}
    <span class="eyebrow">关于本站</span>
    <h1>把家庭的财务安排讲清楚</h1>
    <p class="lead">家庭财富指南（Family Wealth Guide）是一个面向普通家庭的中文财务教育静态站点。我们不销售金融产品，不提供个性化投资建议，只整理原理、公式、假设与可执行的方法。</p>
  </div>
</div>
<section class="prose-page">
  <div class="container">
    <div class="prose">
      <h2 id="what">我们做什么</h2>
      <p>站点由九大栏目与 54 篇原创文章组成，覆盖家庭财务基础、预算与消费、应急储备、子女教育、储蓄与投资、养老规划、保险与保障、财富传承与家庭实践案例。每个栏目都配有可在浏览器本地运行的财务工具，帮助你把文章里的原则换算成自己家庭的数字。</p>
      <p>所有页面都是静态 HTML，工具计算完全在浏览器端完成，不依赖后端服务，也不收集用户输入。</p>
      <h2 id="principles">编辑与内容原则</h2>
      <ul>
        <li><strong>不承诺收益、不夸大回报：</strong>我们不使用“保证收益”“稳赚不赔”“历史收益即未来收益”一类表述。涉及收益率与复利的数字都是基于明示假设的数学推演，而非预测或承诺。</li>
        <li><strong>区分地区与制度差异：</strong>继承、信托、保险、养老金与税务规则因国家与地区而异。涉及中国大陆制度的内容会标明“以中国大陆现行规则为背景”，跨境或跨地区安排提示读者咨询当地持牌专业人士。</li>
        <li><strong>不把工具写成万能规则：</strong>遗嘱、信托、保险等是解决特定问题的工具，各有适用条件、成本与边界，我们在文章中说明其局限，而不是宣称某一种工具可以解决所有传承问题。</li>
        <li><strong>假设透明、来源可查：</strong>每篇文章在文末列出关键假设与参考资料；每个工具在页面下方说明公式、输入范围、边界条件与存储方式。</li>
        <li><strong>重视普通家庭的可执行性：</strong>案例文章基于常见家庭结构合成编写并匿名化处理，展示计算过程与取舍逻辑，不虚构“真实人物”或具体产品业绩。</li>
      </ul>
      <h2 id="sources">数据来源与关键假设</h2>
      <p>本站不是统计数据发布机构，文章中引用的数值主要用于说明方法。以下为常见来源与口径说明：</p>
      <ul>
        <li><strong>通胀与收益率假设：</strong>工具与示例默认通胀率约 2%–3%、长期名义收益率约 3%–5%，仅用于演示长期购买力变化，不代表对未来市场或具体产品的预测。历史收益不代表未来表现。</li>
        <li><strong>退休提取策略：</strong>“4% 规则”源自美国退休规划研究（Bengen, 1994；Trinity 研究等）在特定市场与期限下的历史回测，并不保证适用于其他地区、其他资产配置或更长退休期。本站将其作为历史概念介绍，并说明其局限。</li>
        <li><strong>法律与继承规则：</strong>涉及遗嘱形式、法定继承顺序、遗嘱效力冲突等内容，以《中华人民共和国民法典》继承编的现行规定为背景做一般性介绍；香港、澳门、台湾及境外地区规则不同，文章不混合适用不同法域规则。</li>
        <li><strong>个人养老金：</strong>涉及个人养老金制度时，仅介绍制度框架与公开的年度缴费上限（现行 12,000 元/年，政策可能调整），具体税收优惠与领取规则以财政部门、税务机关及人力资源社会保障部门最新规定为准。</li>
        <li><strong>保险与信托：</strong>保险内容以《中华人民共和国保险法》及一般保险原理为背景；家族信托的门槛与监管要求以现行监管规定为背景，均不构成对具体产品的推荐。</li>
        <li><strong>参考文献：</strong>各文章末尾“假设与资料来源”列出该文参考的公开法律条文、监管文件或经典研究；工具页面列出所用公式。若发现事实或引用错误，欢迎通过项目仓库反馈。</li>
      </ul>
      <h2 id="not">我们不做什么</h2>
      <ul>
        <li>不销售、不代销、不推荐任何具体理财、保险、信托或基金产品；</li>
        <li>不提供个性化投资、法律、税务或保险意见；</li>
        <li>不收集姓名、身份证号、银行账户、家庭住址等不必要的敏感信息；</li>
        <li>不使用远程统计脚本、广告追踪或第三方字体，页面不加载任何外部资源。</li>
      </ul>
      <div class="callout callout-warn"><strong>重要提示：</strong>${esc(SITE.disclaimer)}</div>
      <h2 id="contact">反馈与更正</h2>
      <p>本站为开源静态项目，源码与内容托管在 <a href="https://github.com/steque/family-wealth-guide" target="_blank" rel="noopener noreferrer">github.com/steque/family-wealth-guide</a>。如发现内容错误、过时规则或链接问题，可通过仓库 Issue 反馈。内容最后更新：${esc(SITE.updated)}。</p>
    </div>
  </div>
</section>`,
  })
);

emit(
  "privacy/index.html",
  layout({
    title: "隐私说明",
    description: "家庭财富指南隐私说明：不收集个人敏感信息、不使用 Cookie 与第三方追踪，工具数据仅保存在本机浏览器 localStorage。",
    pagePath: "privacy/",
    depth: 1,
    active: "about",
    main: `
<div class="page-hero">
  <div class="container">
    ${crumbs([{ name: "首页", href: "../" }, { name: "隐私说明" }])}
    <span class="eyebrow">隐私说明</span>
    <h1>你的数据只留在你的浏览器里</h1>
    <p class="lead">本站是纯静态网站，没有后端账户系统，不收集、不存储、不传输你在工具中填写的任何财务数据。</p>
  </div>
</div>
<section class="prose-page">
  <div class="container">
    <div class="prose">
      <h2>我们不收集什么</h2>
      <ul>
        <li>不要求注册、登录，不收集姓名、手机号、邮箱、身份证号、银行卡号、家庭住址等个人身份信息；</li>
        <li>不设置 Cookie，不使用统计分析、广告或第三方追踪脚本；</li>
        <li>不加载外部字体、外部图片或第三方 CDN 资源，页面资源全部来自本站同源文件；</li>
        <li>工具输入不会被发送到任何服务器。</li>
      </ul>
      <h2>工具数据如何保存</h2>
      <p>当你点击“计算并保存”“生成健康评分并保存”“保存进度”或勾选传承清单事项时，输入值会写入你当前浏览器的 localStorage，用于下次打开页面时恢复。键名统一以 <code>fwg:v1:</code> 开头，分别为：</p>
      <ul>
        <li><code>fwg:v1:balance-sheet</code>、<code>fwg:v1:cash-flow</code>、<code>fwg:v1:budget-planner</code>、<code>fwg:v1:emergency-fund</code>、<code>fwg:v1:education-planner</code>、<code>fwg:v1:compound-interest</code>、<code>fwg:v1:retirement-planner</code>、<code>fwg:v1:financial-health</code>、<code>fwg:v1:legacy-checklist</code>。</li>
      </ul>
      <p>这些数据只存在于你使用的设备与浏览器中，不会同步到云端。我们不会收集这些金额，也无法查看它们。</p>
      <h2>如何删除已保存的数据</h2>
      <p>在每个工具页点击“清空并重置”即可删除该工具对应的本地记录并恢复默认值；你也可以在浏览器设置中清除本站点的站点数据。传承清单不收集任何姓名、证件号、账户或密码，仅保存复选框状态。</p>
      <h2>我们不要求填写的敏感信息</h2>
      <p>所有表单只包含金额、比例、年龄、年限等数值字段，以及健康检查的单选项与传承清单的勾选项。请勿在任何输入框中填写姓名、身份证号、银行账号、保单号或其他可识别个人身份的信息。</p>
      <h2>外部链接</h2>
      <p>页面中的外部链接（如项目 GitHub 仓库）仅作为参考；访问外部网站时适用其自身的隐私政策。本站在页面内不嵌入任何第三方内容。</p>
      <h2>免责声明</h2>
      <p>本说明最后更新于 ${esc(SITE.updated)}。${esc(SITE.disclaimer)} 详见 <a href="../disclaimer/">免责声明</a>。</p>
    </div>
  </div>
</section>`,
  })
);

emit(
  "disclaimer/index.html",
  layout({
    title: "免责声明",
    description: "家庭财富指南免责声明：内容为一般性财务教育信息，不构成投资、法律、税务或保险建议，不承诺收益，不同地区规则存在差异。",
    pagePath: "disclaimer/",
    depth: 1,
    active: "about",
    main: `
<div class="page-hero">
  <div class="container">
    ${crumbs([{ name: "首页", href: "../" }, { name: "免责声明" }])}
    <span class="eyebrow">免责声明</span>
    <h1>教育信息，而非个性化建议</h1>
    <p class="lead">使用本站内容与工具前，请先阅读以下说明。它们说明本站内容的性质、边界与局限。</p>
  </div>
</div>
<section class="prose-page">
  <div class="container">
    <div class="prose">
      <h2>一般性信息，不构成专业意见</h2>
      <p>家庭财富指南提供的文章、案例、清单与计算工具均为面向普通公众的一般性财务教育信息，不构成投资建议、法律意见、税务意见、保险建议或任何形式的个性化规划服务。你应结合自身收入、负债、家庭结构、风险承受能力与所在地区法律独立判断，或在做决定前咨询持牌投资顾问、律师、税务师、保险经纪或相应专业人士。</p>
      <h2>不承诺收益，不预测未来</h2>
      <p>本站不使用“保证收益”“稳赚不赔”“保本高收益”等表述。工具中出现的收益率、复利终值、退休资金与教育金金额均为基于页面所列假设的数学推演，不代表实际结果，也不构成任何形式的收益承诺。历史数据与历史收益不代表未来表现；投资可能亏损本金。</p>
      <h2>地区差异</h2>
      <p>继承、遗嘱、信托、保险、养老金、税务与社会保障规则因国家、地区与时间而异。本站涉及中国大陆制度的内容以公开的现行法律与监管框架为背景做一般性介绍；香港、澳门、台湾及其他国家和地区适用不同规则，不能混用或直接套用。跨境资产与跨境家庭安排请分别咨询相关法域的持牌专业人士。</p>
      <h2>工具与计算的局限</h2>
      <ul>
        <li>工具结果依赖你输入的数值与页面列示的简化假设，未考虑全部税费、费用、汇率、政策变化与市场波动；</li>
        <li>所有公式与实现均公开说明，但程序仍可能存在错误或遗漏；如发现异常，请以专业人士核算与官方规则为准；</li>
        <li>工具仅供学习与初步估算，不应作为投保、投资、贷款、税务申报或订立法律文件的唯一依据。</li>
      </ul>
      <h2>保险、信托与传承内容</h2>
      <p>关于医疗险、重疾险、寿险、意外险、家族信托、保险金信托与遗嘱的介绍用于说明一般概念与常见分工，不推荐任何具体产品或机构。保险责任、等待期、免责条款、受益人指定与理赔以保险合同及当地监管规定为准；遗嘱与信托文件的效力取决于当地法律与具体文件内容，需由当地执业律师起草或审核。</p>
      <h2>案例说明</h2>
      <p>“家庭案例”栏目中的家庭均为基于常见家庭结构合成的示例，人物与细节经过匿名化与虚构处理，不指向任何真实个人；案例中的数字与安排仅用于演示计算方法和取舍思路，不应被复制为个人方案。</p>
      <h2>外部链接</h2>
      <p>本站可能包含指向第三方网站（如项目 GitHub 仓库）的链接，仅为方便查阅。我们不对第三方网站的内容、准确性或隐私做法负责。</p>
      <p>本页与站内所有内容最后更新于 ${esc(SITE.updated)}。继续使用本站即表示你理解上述限制。</p>
    </div>
  </div>
</section>`,
  })
);

/* ------------------------------------------------------------------ */
/* 8. 404 页面                                                         */
/* ------------------------------------------------------------------ */
emit(
  "404.html",
  layout({
    title: "页面未找到",
    description: "你访问的页面不存在或已移动。返回家庭财富指南首页继续浏览。",
    pagePath: "404.html",
    depth: 0,
    active: "",
    noindex: true,
    absoluteBase: true,
    main: `
<section class="not-found">
  <div class="container">
    <div class="code" aria-hidden="true">404</div>
    <h1>这个页面没有找到</h1>
    <p>链接可能已失效或地址输入有误。你可以回到首页，或从九大栏目与财务工具重新开始。</p>
    <div class="hero-actions">
      <a class="btn btn-primary" href="/family-wealth-guide/">返回首页 ${icon("arrow")}</a>
      <a class="btn btn-outline" href="/family-wealth-guide/sections/">浏览九大栏目</a>
      <a class="btn btn-outline" href="/family-wealth-guide/tools/">打开财务工具</a>
    </div>
  </div>
</section>`,
  })
);

/* ------------------------------------------------------------------ */
/* 9. 复制静态资源、sitemap、robots、.nojekyll                           */
/* ------------------------------------------------------------------ */
function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}
copyDir(path.join(ROOT, "assets"), path.join(DIST, "assets"));
fs.writeFileSync(path.join(DIST, ".nojekyll"), "", "utf8");

const pageUrls = [
  "",
  "sections/",
  ...SECTIONS.map((s) => `sections/${s.slug}/`),
  "articles/",
  ...articles.map((a) => a.url),
  "tools/",
  ...TOOLS.map((t) => `tools/${t.slug}/`),
  "about/",
  "privacy/",
  "disclaimer/",
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pageUrls
  .map((p) => `  <url><loc>${SITE.url}${p}</loc><lastmod>${SITE.updated}</lastmod><changefreq>${p === "" ? "weekly" : "monthly"}</changefreq><priority>${p === "" ? "1.0" : p.startsWith("sections/") || p.startsWith("tools/") ? "0.8" : "0.7"}</priority></url>`)
  .join("\n")}
</urlset>
`;
emit("sitemap.xml", sitemap);
emit("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${SITE.url}sitemap.xml\n`);

console.log(`构建完成：${written.filter((w) => w.endsWith(".html")).length} 个 HTML 页面，${articles.length} 篇文章，${SECTIONS.length} 个栏目，${TOOLS.length} 个工具。`);
console.log(`文章平均字数：${Math.round(articles.reduce((s, a) => s + a.chars, 0) / articles.length)} 字；最短 ${Math.min(...articles.map((a) => a.chars))} 字。`);
