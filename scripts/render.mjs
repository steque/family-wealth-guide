import { SITE, SECTIONS, TOOLS } from "./config.mjs";

export function esc(s = "") {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const ICONS = {
  scale: '<path d="M12 3v18M5 7h14M5 7l-3 6a3 3 0 0 0 6 0L5 7Zm14 0-3 6a3 3 0 0 0 6 0l-3-6ZM8 21h8"/>',
  flow: '<path d="M4 7h11a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h11"/><path d="m17 16 3 3-3 3"/><path d="m17 4 3 3-3 3"/>',
  pie: '<path d="M12 3a9 9 0 1 0 9 9h-9V3Z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15V3.5Z"/>',
  shield: '<path d="M12 3 5 6v6c0 4.4 3 7.8 7 9 4-1.2 7-4.6 7-9V6l-7-3Z"/><path d="m9 12 2 2 4-4"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15Z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5A2.5 2.5 0 0 1 4 20.5ZM8 7h8M8 11h6"/>',
  growth: '<path d="M4 19h16M5 15l4-4 3 3 6-7"/><path d="M15 7h3v3"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  heart: '<path d="M12 20s-7-4.4-7-9.5A4 4 0 0 1 12 7a4 4 0 0 1 7 3.5C19 15.6 12 20 12 20Z"/><path d="M8 12h2l1-2 2 4 1-2h2"/>',
  scroll: '<path d="M7 3h11a1 1 0 0 1 1 1v14a3 3 0 0 0 3 3H8a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2Z"/><path d="M8 7h7M8 11h7M8 15h5"/><path d="M18 4v14"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  check: '<path d="m5 12 4 4L19 7"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  alert: '<path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9v5M12 17h.01"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  tag: '<path d="m3 12 9-9h8v8l-9 9-8-8Z"/><circle cx="16" cy="8" r="1.5"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  home: '<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10M9 20v-6h6v6"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  spark: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 5a3.5 3.5 0 0 1 0 6.8M18 20a6.5 6.5 0 0 0-2-4.7"/>',
  document: '<path d="M6 3h8l4 4v14H6V3Z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  calculator: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 18h.01M12 18h.01M16 18h.01"/>',
  leaf: '<path d="M20 4C10 4 4 9 4 16c0 2 1 4 1 4s2-9 13-12"/><path d="M5 20c0-6 4-10 10-11"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.5-3M4 4v4h4M4 13a8 8 0 0 0 14.5 3M20 20v-4h-4"/>',
  print: '<path d="M7 8V3h10v5M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><rect x="7" y="14" width="10" height="7"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>',
  save: '<path d="M5 3h11l4 4v14H5V3Z"/><path d="M8 3v6h7V3M8 21v-7h8v7"/>',
};

export function icon(name, cls = "") {
  const body = ICONS[name] || ICONS.info;
  return `<svg class="icon ${cls}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

function inline(text) {
  let out = esc(text);
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  return out;
}

export function renderMarkdown(md) {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const html = [];
  const toc = [];
  let i = 0;
  let headingIndex = 0;

  const flushParagraph = (buf) => {
    if (!buf.length) return;
    html.push(`<p>${inline(buf.join(""))}</p>`);
    buf.length = 0;
  };
  const para = [];

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      flushParagraph(para);
      i += 1;
      continue;
    }

    // Table
    if (trimmed.startsWith("|") && lines[i + 1] && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
      flushParagraph(para);
      const head = trimmed.split("|").slice(1, -1).map((c) => c.trim());
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(lines[i].trim().split("|").slice(1, -1).map((c) => c.trim()));
        i += 1;
      }
      html.push('<div class="table-wrap"><table><thead><tr>' + head.map((c) => `<th>${inline(c)}</th>`).join("") + "</tr></thead><tbody>");
      for (const row of rows) {
        html.push("<tr>" + row.map((c) => `<td>${inline(c)}</td>`).join("") + "</tr>");
      }
      html.push("</tbody></table></div>");
      continue;
    }

    // Headings
    const hMatch = trimmed.match(/^(#{2,3})\s+(.+)$/);
    if (hMatch) {
      flushParagraph(para);
      const level = hMatch[1].length;
      headingIndex += 1;
      const id = `sec-${headingIndex}`;
      const text = hMatch[2].trim();
      toc.push({ level, id, text });
      html.push(`<h${level} id="${id}">${inline(text)}</h${level}>`);
      i += 1;
      continue;
    }

    // Blockquote / callout
    if (trimmed.startsWith("> ")) {
      flushParagraph(para);
      const buf = [];
      while (i < lines.length && lines[i].trim().startsWith("> ")) {
        buf.push(lines[i].trim().slice(2).trim());
        i += 1;
      }
      const joined = buf.join(" ");
      const isWarn = /^(注意|风险提示|提醒|重要)/.test(joined.replace(/\*\*/g, ""));
      html.push(`<aside class="callout ${isWarn ? "callout-warn" : "callout-info"}">${inline(joined)}</aside>`);
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      flushParagraph(para);
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ""));
        i += 1;
      }
      html.push("<ul>" + items.map((it) => `<li>${inline(it)}</li>`).join("") + "</ul>");
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      flushParagraph(para);
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
        i += 1;
      }
      html.push("<ol>" + items.map((it) => `<li>${inline(it)}</li>`).join("") + "</ol>");
      continue;
    }

    para.push(trimmed);
    i += 1;
  }
  flushParagraph(para);
  return { html: html.join("\n"), toc };
}

export function formatDate(iso) {
  const [y, m, d] = iso.split("-");
  return `${y} 年 ${Number(m)} 月 ${Number(d)} 日`;
}

export function jsonLdScript(obj) {
  return `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`;
}

const NAV_LINKS = [
  { key: "home", label: "首页", path: "" },
  { key: "sections", label: "九大栏目", path: "sections/" },
  { key: "tools", label: "财务工具", path: "tools/" },
  { key: "articles", label: "全部文章", path: "articles/" },
  { key: "about", label: "关于本站", path: "about/" },
];

export function layout({
  title,
  description,
  pagePath = "",
  depth = 0,
  active = "",
  bodyClass = "",
  main = "",
  jsonLd = null,
  ogType = "website",
  image = "assets/images/og-cover.png",
  noindex = false,
  headExtra = "",
  bodyAttrs = "",
  absoluteBase = false,
}) {
  const prefix = absoluteBase ? "/family-wealth-guide/" : depth === 0 ? "./" : "../".repeat(depth);
  const canonical = SITE.url + pagePath;
  const fullTitle = title ? `${title}｜${SITE.name}` : `${SITE.name}｜${SITE.tagline}`;
  const desc = description || SITE.description;
  const nav = NAV_LINKS.map(
    (l) => `<a href="${prefix}${l.path}"${l.key === active ? ' class="is-active" aria-current="page"' : ""}>${l.label}</a>`
  ).join("");

  const footerSections = SECTIONS.map((s) => `<li><a href="${prefix}sections/${s.slug}/">${s.name}</a></li>`).join("");
  const footerTools = TOOLS.map((t) => `<li><a href="${prefix}tools/${t.slug}/">${t.name}</a></li>`).join("");

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="author" content="${esc(SITE.author)}">
<meta name="theme-color" content="#143d31">
${headExtra ? headExtra + "\n" : ""}
${noindex ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="index,follow">'}
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:site_name" content="${esc(SITE.name)}">
<meta property="og:type" content="${ogType}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(SITE.url + image)}">
<meta property="og:locale" content="zh_CN">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(fullTitle)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(SITE.url + image)}">
<link rel="icon" href="${prefix}assets/images/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${prefix}assets/css/style.css">
<script src="${prefix}assets/js/main.js" defer></script>
${jsonLd ? jsonLdScript(jsonLd) : ""}
</head>
<body class="${esc(bodyClass)}" data-depth="${depth}"${bodyAttrs ? " " + bodyAttrs : ""}>
<a class="skip-link" href="#main">跳到主要内容</a>
<header class="site-header" id="siteHeader">
  <div class="container header-inner">
    <a class="brand" href="${prefix}" aria-label="${esc(SITE.name)}首页">
      <img src="${prefix}assets/images/logo-mark.svg" alt="" width="40" height="40">
      <span class="brand-text"><strong>${esc(SITE.name)}</strong><small>${esc(SITE.enName)}</small></span>
    </a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="siteNav" aria-label="打开导航菜单">
      <span></span><span></span><span></span>
    </button>
    <nav class="site-nav" id="siteNav" aria-label="主导航">${nav}</nav>
  </div>
</header>
<main id="main" tabindex="-1">
${main}
</main>
<footer class="site-footer">
  <div class="container">
    <div class="footer-top">
      <div class="footer-brand">
        <a class="brand brand-light" href="${prefix}">
          <img src="${prefix}assets/images/logo-mark.svg" alt="" width="40" height="40">
          <span class="brand-text"><strong>${esc(SITE.name)}</strong><small>${esc(SITE.enName)}</small></span>
        </a>
        <p>面向普通家庭的长期财务规划指南。不承诺收益，不推销产品，只把原理、假设和方法讲清楚。</p>
        <p class="footer-meta">内容更新：${esc(SITE.updated)}</p>
      </div>
      <div class="footer-col">
        <h2>九大栏目</h2>
        <ul>${footerSections}</ul>
      </div>
      <div class="footer-col">
        <h2>财务工具</h2>
        <ul>${footerTools}</ul>
      </div>
      <div class="footer-col">
        <h2>关于</h2>
        <ul>
          <li><a href="${prefix}about/">关于本站</a></li>
          <li><a href="${prefix}about/#principles">编辑与内容原则</a></li>
          <li><a href="${prefix}about/#sources">数据来源与假设</a></li>
          <li><a href="${prefix}privacy/">隐私说明</a></li>
          <li><a href="${prefix}disclaimer/">免责声明</a></li>
          <li><a href="${prefix}articles/">全部文章</a></li>
          <li><a href="${prefix}tools/">全部工具</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-disclaimer">
      <strong>重要提示：</strong>${esc(SITE.disclaimer)}
    </div>
    <div class="footer-bottom">
      <p>© ${esc(SITE.updated.slice(0, 4))} ${esc(SITE.name)} · ${esc(SITE.enName)}</p>
      <p>纯静态站点 · 工具数据仅保存在你的浏览器本地</p>
    </div>
  </div>
</footer>
</body>
</html>
`;
}
