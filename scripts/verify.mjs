/**
 * 浏览器端验收（Playwright）：npm run verify
 * 覆盖：全站页面加载、控制台错误、链接、SEO、响应式、工具公式/校验/存储、404、子路径部署。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { startServer, PREFIX } from "./serve.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");
const SHOTS = path.join(ROOT, "docs", "screenshots");
fs.mkdirSync(SHOTS, { recursive: true });

const PORT = 4173;
const BASE = `http://127.0.0.1:${PORT}${PREFIX}`;
const LOCAL_CHROME = path.join(process.env.LOCALAPPDATA || "", "ms-playwright", "chromium-1255", "chrome-win64", "chrome.exe");

const results = { passed: 0, failed: [], startedAt: new Date().toISOString() };
let currentSection = "";
function section(name) {
  currentSection = name;
  console.log(`\n[${name}]`);
}
function check(name, cond, detail = "") {
  if (cond) {
    results.passed += 1;
  } else {
    results.failed.push(`${currentSection} :: ${name}${detail ? " :: " + detail : ""}`);
    console.log(`  ✗ ${name}${detail ? " :: " + detail : ""}`);
  }
}
function parseAmount(text) {
  if (!text) return NaN;
  const t = String(text).replace(/,/g, "").trim();
  const num = parseFloat(t.replace(/[^\d.]/g, ""));
  if (!Number.isFinite(num)) return NaN;
  let v = num;
  if (t.includes("亿")) v *= 1e8;
  else if (t.includes("万")) v *= 1e4;
  return /-/.test(t) ? -v : v;
}
const rel = (x, y) => Math.abs(x - y) / Math.max(1, Math.abs(y));

function walkHtml(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return walkHtml(p);
    return p.endsWith(".html") ? [p] : [];
  });
}
function urlFor(relPath) {
  if (relPath === "index.html") return "/";
  if (relPath === "404.html") return "/no-such-page-for-404-test";
  if (relPath.endsWith("/index.html")) return "/" + relPath.slice(0, -"index.html".length);
  return "/" + relPath;
}

const server = await startServer(PORT);
const executablePath = fs.existsSync(LOCAL_CHROME) ? LOCAL_CHROME : undefined;
const browser = await chromium.launch({ executablePath, headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "zh-CN" });

const consoleErrors = [];
const pageErrors = [];
const failedRequests = [];
const externalRequests = [];
let tracking = true;

const EXPECTED_404 = /\/no-such-page-for-404-test|\/not-exist-abc|\/deep\/nested\/missing/;
function attach(page) {
  page.on("console", (msg) => {
    if (msg.type() === "error" && tracking && !EXPECTED_404.test(page.url())) consoleErrors.push(`${page.url()} :: ${msg.text()}`);
  });
  page.on("pageerror", (e) => {
    if (tracking) pageErrors.push(`${page.url()} :: ${e.message}`);
  });
  page.on("requestfailed", (req) => {
    const err = req.failure()?.errorText || "";
    if (err === "net::ERR_ABORTED") return; // 页面快速跳转时被浏览器取消的旧请求
    if (tracking && !EXPECTED_404.test(req.url())) failedRequests.push(`${req.url()} :: ${err}`);
  });
  page.on("request", (req) => {
    const u = req.url();
    if (!u.startsWith("http://127.0.0.1") && !u.startsWith("data:") && !u.startsWith("blob:")) externalRequests.push(u);
  });
  page.on("response", (res) => {
    if (res.status() >= 400 && tracking && !EXPECTED_404.test(res.url())) failedRequests.push(`${res.status()} ${res.url()}`);
  });
}
context.on("page", attach);
const page = await context.newPage();

/* ------------------------------------------------------------------ */
section("1. 子路径与全站页面加载（80 页）");
const sub = await page.goto(BASE + "/", { waitUntil: "load" });
check("通过 /family-wealth-guide/ 子路径访问首页返回 200", sub && sub.status() === 200);
check("首页标题与品牌正确", (await page.title()).includes("家庭财富指南"));
const rootRedirect = await context.request.get(`http://127.0.0.1:${PORT}/`, { maxRedirects: 0 });
check("根路径重定向到 /family-wealth-guide/", [301, 302, 307, 308].includes(rootRedirect.status()) && (rootRedirect.headers()["location"] || "").includes("/family-wealth-guide/"));

const htmlFiles = walkHtml(DIST);
const pages = htmlFiles.map((f) => {
  const relPath = path.relative(DIST, f).split(path.sep).join("/");
  return { rel: relPath, url: BASE + urlFor(relPath) };
});
check("HTML 页面数量为 80", pages.length === 80, String(pages.length));

const JOBS = pages.find((p) => p.rel === "about/index.html");
const anchorSet = new Set();
let loaded = 0;
for (const p of pages) {
  const errorsBefore = consoleErrors.length + pageErrors.length + failedRequests.length;
  let resp;
  try {
    resp = await page.goto(p.url, { waitUntil: "load", timeout: 30000 });
  } catch (e) {
    check(`页面可加载 ${p.rel}`, false, e.message);
    continue;
  }
  const is404 = p.rel === "404.html";
  const statusOk = is404 ? resp && resp.status() === 404 : resp && resp.status() === 200;
  if (!statusOk) {
    check(`页面状态码 ${p.rel}`, false, `status=${resp ? resp.status() : "null"}`);
    continue;
  }
  await page.evaluate(async () => {
    document.querySelectorAll("img").forEach((i) => (i.loading = "eager"));
    await Promise.all(
      Array.from(document.images).map((i) =>
        i.complete
          ? Promise.resolve()
          : new Promise((r) => {
              i.onload = r;
              i.onerror = r;
            })
      )
    );
  });
  const info = await page.evaluate(() => ({
    title: document.title,
    lang: document.documentElement.lang,
    desc: document.querySelector('meta[name="description"]')?.content || "",
    canonical: document.querySelector('link[rel="canonical"]')?.href || "",
    h1: document.querySelectorAll("h1").length,
    imgs: Array.from(document.images).map((i) => ({ src: i.currentSrc || i.src, ok: i.complete && i.naturalWidth > 0, alt: i.hasAttribute("alt") })),
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    ld: Array.from(document.querySelectorAll('script[type="application/ld+json"]')).map((s) => s.textContent),
    anchors: Array.from(document.querySelectorAll("a[href]")).map((a) => a.getAttribute("href")),
    cssLoaded: Array.from(document.styleSheets).length > 0,
  }));
  if (p.rel !== "404.html") {
    anchorSet.add(new URL(p.url).pathname);
    for (const a of info.anchors) {
      if (!a || /^(https?:|mailto:|tel:|javascript:|data:)/.test(a)) continue;
      const abs = new URL(a, p.url);
      if (abs.origin === `http://127.0.0.1:${PORT}`) anchorSet.add(abs.pathname + abs.hash);
    }
  }
  const bad =
    !info.title ||
    info.lang !== "zh-CN" ||
    !info.desc ||
    !info.canonical.startsWith("https://steque.github.io/family-wealth-guide/") ||
    info.h1 !== 1 ||
    !info.cssLoaded ||
    info.overflow > 1;
  if (bad) {
    check(
      `页面结构/SEO/布局 ${p.rel}`,
      false,
      JSON.stringify({ title: !!info.title, lang: info.lang, desc: !!info.desc, canonical: info.canonical, h1: info.h1, css: info.cssLoaded, overflow: info.overflow })
    );
  }
  for (const img of info.imgs) {
    if (!img.ok || !img.alt) check(`图片加载与 alt ${p.rel}`, false, img.src);
  }
  try {
    info.ld.forEach((txt) => JSON.parse(txt));
  } catch (e) {
    check(`JSON-LD 解析 ${p.rel}`, false, e.message);
  }
  if (p.rel !== "404.html" && p.rel !== "sections/index.html") {
    // 每个非 404 页面命中一次加载
  }
  if (consoleErrors.length + pageErrors.length + failedRequests.length > errorsBefore) {
    check(`无控制台错误/请求失败 ${p.rel}`, false, [...consoleErrors, ...pageErrors, ...failedRequests].slice(errorsBefore).join(" | "));
  }
  loaded += 1;
}
check("全部 80 个页面加载成功且无结构/图片错误", loaded === 80, String(loaded));

/* ------------------------------------------------------------------ */
section("2. 内部链接、资源与 sitemap 可达性");
let brokenLinks = [];
for (const a of anchorSet) {
  try {
    const r = await context.request.get(`http://127.0.0.1:${PORT}${a.split("#")[0]}`, { maxRedirects: 0 });
    if (![200, 304].includes(r.status())) brokenLinks.push(`${a} -> ${r.status()}`);
  } catch (e) {
    brokenLinks.push(`${a} -> ${e.message}`);
  }
}
check("全部内部链接与资源返回 200", brokenLinks.length === 0, brokenLinks.slice(0, 8).join("; "));
console.log(`  已请求 ${anchorSet.size} 个内部 URL。`);

const sitemapXml = fs.readFileSync(path.join(DIST, "sitemap.xml"), "utf8");
const locs = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const sitemapBad = [];
for (const loc of locs) {
  const u = loc.replace("https://steque.github.io/family-wealth-guide/", BASE + "/");
  const r = await context.request.get(u);
  if (r.status() !== 200) sitemapBad.push(`${loc} -> ${r.status()}`);
}
check(`sitemap 全部 ${locs.length} 个 URL 可访问（200）`, sitemapBad.length === 0 && locs.length === 79, sitemapBad.slice(0, 5).join("; "));

const robotsTxt = await (await context.request.get(BASE + "/robots.txt")).text();
check("robots.txt 可访问且指向 sitemap", robotsTxt.includes("Sitemap: https://steque.github.io/family-wealth-guide/sitemap.xml"));

const svgNames = fs.readdirSync(path.join(DIST, "assets", "images")).filter((f) => f.endsWith(".svg"));
let svgBad = [];
for (const n of svgNames) {
  const r = await context.request.get(`${BASE}/assets/images/${n}`);
  const t = await r.text();
  if (r.status() !== 200 || !t.includes("<svg") || !t.includes("</svg>") || /<script/i.test(t)) svgBad.push(n);
}
check(`全部 ${svgNames.length} 个 SVG 资源可访问且格式有效`, svgBad.length === 0, svgBad.join(", "));

/* ------------------------------------------------------------------ */
section("3. 404 页面");
{
  const r = await page.goto(`${BASE}/not-exist-abc/def`, { waitUntil: "load" });
  check("不存在路径返回 HTTP 404", r && r.status() === 404);
  check("404 页面展示友好提示", (await page.textContent("h1")).includes("没有找到"));
  const cssOk = await page.evaluate(() => Array.from(document.styleSheets).length > 0 && getComputedStyle(document.querySelector(".site-header")).position === "sticky");
  check("404 页面样式正常（子路径下 base 生效）", cssOk);
  await page.click('.not-found a.btn-primary');
  await page.waitForLoadState("load");
  check("404 页“返回首页”链接可用", page.url() === BASE + "/" && (await page.locator("h1").count()) === 1);
  await page.goto(`${BASE}/deep/nested/missing/`, { waitUntil: "load" });
  const cssOk2 = await page.evaluate(() => Array.from(document.styleSheets).length > 0 && getComputedStyle(document.querySelector(".site-header")).position === "sticky");
  check("深层路径 404 样式仍正常", cssOk2);
}

/* ------------------------------------------------------------------ */
section("4. 首页、栏目与内容检查");
await page.goto(BASE + "/", { waitUntil: "load" });
check("首页 Hero 标题完整", (await page.textContent(".hero h1")).includes("讲清楚") && (await page.textContent(".hero h1")).includes("做得到"));
check("首页 Hero 插画加载", await page.locator(".hero-art img").evaluate((i) => i.complete && i.naturalWidth > 0));
check("首页展示 9 个栏目卡片", (await page.locator("#sections .section-card").count()) === 9);
check("首页展示 9 个工具卡片", (await page.locator("#tools .tool-card").count()) === 9);
const homeText = await page.textContent("main");
check("首页包含免责声明提示", homeText.includes("不构成投资、税务、法律或保险建议") && homeText.includes("不承诺收益"));
await page.screenshot({ path: path.join(SHOTS, "home-desktop.png") });

const sectionCards = await context.request.get(`${BASE}/sections/`);
check("栏目总览页可访问且包含全部 9 个栏目", sectionCards.status() === 200 && (await sectionCards.text()).includes("财富传承"));
for (const s of ["money-basics", "budgeting", "emergency", "education", "investing", "retirement", "insurance", "legacy", "cases"]) {
  await page.goto(`${BASE}/sections/${s}/`, { waitUntil: "load" });
  const count = await page.locator(".article-list .article-row").count();
  check(`栏目 ${s} 展示 6 篇文章`, count === 6, String(count));
}
await page.goto(`${BASE}/sections/cases/`, { waitUntil: "load" });
check("案例栏目说明为合成/匿名案例", (await page.textContent("main")).includes("合成"));
await page.goto(`${BASE}/sections/legacy/`, { waitUntil: "load" });
check("传承栏目包含地区规则差异提示", (await page.textContent("main")).includes("香港") && (await page.textContent("main")).includes("中国大陆"));
await page.screenshot({ path: path.join(SHOTS, "section-legacy.png") });

// 文章页
await page.goto(`${BASE}/articles/`, { waitUntil: "load" });
check("全部文章页列出 9 个分组", (await page.locator(".article-group").count()) === 9);
check("全部文章页共 54 条文章链接", (await page.locator(".mini-list a").count()) === 54);
await page.click('[data-filter="emergency"]');
check("文章筛选功能可用", (await page.locator(".article-group:not([hidden])").count()) === 1 && (await page.textContent("#filterResultCount")).includes("6"));
await page.click('[data-filter="all"]');

await page.goto(`${BASE}/articles/family-balance-sheet-guide/`, { waitUntil: "load" });
const artMeta = await page.evaluate(() => ({
  h1: document.querySelector("h1")?.textContent || "",
  bodyLen: (document.querySelector(".article-body")?.textContent || "").replace(/\s+/g, "").length,
  toc: document.querySelectorAll(".article-toc a").length,
  hasAssumption: document.querySelector(".assumption-box")?.textContent.includes("假设与资料来源"),
  hasDisclaimer: document.querySelector(".article-disclaimer")?.textContent.includes("不构成投资、税务、法律或保险建议"),
  hasRegionOrGeneral: document.querySelector(".article-disclaimer")?.textContent.length > 60,
  ld: JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent),
}));
check("文章页正文充实（≥800 字）", artMeta.bodyLen >= 800, String(artMeta.bodyLen));
check("文章页包含目录、假设来源与免责声明", artMeta.toc >= 2 && artMeta.hasAssumption && artMeta.hasDisclaimer);
check("文章页输出 Article 结构化数据", JSON.stringify(artMeta.ld).includes('"@type":"Article"'));
const articleCount = fs.readdirSync(path.join(DIST, "articles"), { withFileTypes: true }).filter((e) => e.isDirectory()).length;
check("生成文章目录 54 个", articleCount === 54, String(articleCount));
await page.screenshot({ path: path.join(SHOTS, "article-sample.png") });

/* ------------------------------------------------------------------ */
section("5. 响应式布局（375 / 390 / 430 / 768 / 1024 / 1440）");
const widths = [375, 390, 430, 768, 1024, 1440];
const responsivePages = [
  ["home", "/", []],
  ["section", "/sections/money-basics/", []],
  ["article", "/articles/emergency-fund-how-much/", []],
  ["tool", "/tools/retirement-planner/", []],
];
for (const w of widths) {
  await page.setViewportSize({ width: w, height: w <= 430 ? 844 : 1000 });
  for (const [name, p] of responsivePages) {
    await page.goto(BASE + p, { waitUntil: "load" });
    const dims = await page.evaluate(() => {
      const over = document.documentElement.scrollWidth - window.innerWidth;
      const wide = Array.from(document.querySelectorAll("body *"))
        .filter((el) => {
          const r = el.getBoundingClientRect();
          if (!(r.width > 0 && r.right > window.innerWidth + 2)) return false;
          if (getComputedStyle(el).position === "fixed") return false;
          // 位于横向滚动容器内部的内容（如表格、公式）属于预期可滚动区域
          let p = el.parentElement;
          while (p && p !== document.body) {
            const ox = getComputedStyle(p).overflowX;
            if (ox === "auto" || ox === "scroll" || ox === "hidden") return false;
            p = p.parentElement;
          }
          return true;
        })
        .slice(0, 3)
        .map((el) => `${el.tagName}.${el.className}`);
      return { over, wide };
    });
    check(`无横向溢出 ${name} @${w}px`, dims.over <= 1 && dims.wide.length === 0, `overflow=${dims.over} ${dims.wide.join(",")}`);
  }
  await page.goto(BASE + "/", { waitUntil: "load" });
  await page.screenshot({ path: path.join(SHOTS, `responsive-home-${w}.png`) });
}
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(BASE + "/", { waitUntil: "load" });
const navDisplayBefore = await page.locator("#siteNav").evaluate((el) => getComputedStyle(el).display);
const toggleVisible = await page.locator(".nav-toggle").isVisible();
await page.click(".nav-toggle");
const navDisplayAfter = await page.locator("#siteNav").evaluate((el) => getComputedStyle(el).display);
const expanded = await page.locator(".nav-toggle").getAttribute("aria-expanded");
check("移动端导航默认收起、点击后展开", navDisplayBefore === "none" && navDisplayAfter !== "none" && expanded === "true" && toggleVisible);
await page.screenshot({ path: path.join(SHOTS, "home-mobile-nav.png") });
await page.click('#siteNav a[href$="sections/"]');
await page.waitForLoadState("load");
check("移动端导航可跳转到栏目页", page.url() === BASE + "/sections/");
await page.goto(BASE + "/", { waitUntil: "load" });
await page.screenshot({ path: path.join(SHOTS, "home-mobile.png") });
await page.setViewportSize({ width: 1440, height: 1000 });

/* ------------------------------------------------------------------ */
section("6. 工具：输入校验、公式、边界、LocalStorage 与清除");
async function openTool(slug) {
  await page.goto(`${BASE}/tools/${slug}/`, { waitUntil: "load" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "load" });
  check(`工具页 ${slug} 无 JS 报错且表单存在`, (await page.locator("#toolForm").count()) === 1);
}
async function submit() {
  await page.click('#toolForm button[type="submit"]');
  await page.waitForTimeout(60);
}
async function textOf(sel) {
  return (await page.textContent(sel)) || "";
}
async function storageHas(slug) {
  return page.evaluate((s) => localStorage.getItem("fwg:v1:" + s) !== null, slug);
}
async function lastStatus() {
  const el = page.locator("#toolStatus");
  return { text: (await el.textContent()) || "", cls: (await el.getAttribute("class")) || "" };
}
async function reloadAndValue(sel) {
  await page.reload({ waitUntil: "load" });
  return page.inputValue(sel);
}
async function expectError(slug, field, badValue, note) {
  await openTool(slug);
  await page.fill(`#f-${field}`, String(badValue));
  await submit();
  const err = await textOf(`[data-error-for="${field}"]`);
  const cls = await page.locator(`#f-${field}`).getAttribute("class");
  check(`输入校验：${note} 显示错误`, err.length > 0 && (cls || "").includes("is-invalid"), `err="${err}"`);
}
async function testClear(slug, field = "#f-cash", defaultValue = "30000") {
  await page.click("[data-clear]");
  await page.waitForTimeout(60);
  const has = await storageHas(slug);
  const val = await page.inputValue(field);
  check(`${slug} 清除后删除 localStorage 并恢复默认值`, !has && val === String(defaultValue), `has=${has} val=${val}`);
}

// 6.1 家庭资产负债表
await openTool("balance-sheet");
{
  const net = parseAmount(await textOf("#bs-networth"));
  check("资产负债表默认净资产计算正确（2,150,000 − 950,000 = 1,200,000）", rel(net, 1200000) < 0.01, String(net));
  const ratio = await textOf("#bs-debt-ratio");
  check("资产负债表默认负债率计算正确（44.2%）", ratio === "44.2%", ratio);
  check("资产负债表默认可变现资产为 23.0 万元", rel(parseAmount(await textOf("#bs-liquid")), 230000) < 0.01);
  const liqMonths = await textOf("#bs-liq-months");
  check("资产负债表流动性月数正确（230000 / 8000 = 28.8 个月）", liqMonths.includes("28.8"), liqMonths);
  await page.fill("#f-cash", "100000");
  await submit();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("fwg:v1:balance-sheet") || "{}"));
  check("资产负债表保存到 fwg:v1:balance-sheet", saved.values && saved.values.cash === "100000");
  check("保存提示出现", (await textOf("[data-saved-note]")).includes("已保存"));
  const restored = await reloadAndValue("#f-cash");
  const net2 = parseAmount(await textOf("#bs-networth"));
  check("资产负债刷新后恢复保存值并重算（净资产 +70,000）", restored === "100000" && rel(net2, 1270000) < 0.01, `${restored} / ${net2}`);
  await testClear("balance-sheet", "#f-cash", "30000");
  await expectError("balance-sheet", "cash", "-100", "资产负债表现金为负数");
  // 边界：全 0
  await openTool("balance-sheet");
  for (const f of ["cash", "deposits", "investments", "realEstate", "vehicle", "otherAssets", "mortgage", "consumerDebt", "creditCards", "otherDebt", "monthlyExpense"]) {
    await page.fill(`#f-${f}`, "0");
  }
  await submit();
  const zeroTexts = [await textOf("#bs-networth"), await textOf("#bs-debt-ratio"), await textOf("#bs-liq-months"), await lastStatus()];
  const zero = zeroTexts.join(" ");
  check("资产负债表全 0 边界不出现 NaN/Infinity", !/NaN|Infinity|undefined/.test(zero) && zero.includes("¥0") && zero.includes("—"), zero.slice(0, 120));
  // 资不抵债
  await page.fill("#f-cash", "10000");
  await page.fill("#f-mortgage", "50000");
  await submit();
  const negStatus = await lastStatus();
  check("资产负债表资不抵债给出红色预警", negStatus.cls.includes("danger") && negStatus.text.includes("净资产为负"), negStatus.cls);
}

// 6.2 家庭现金流计算器
await openTool("cash-flow");
{
  check("现金流默认月收入 21,000", parseAmount(await textOf("#cf-income")) === 21000);
  check("现金流默认月支出 16,500", parseAmount(await textOf("#cf-expense")) === 16500);
  check("现金流默认月结余 4,500", parseAmount(await textOf("#cf-net")) === 4500);
  check("现金流默认储蓄率 21.4%", (await textOf("#cf-rate")) === "21.4%");
  check("现金流默认年度结余 54,000", parseAmount(await textOf("#cf-annual")) === 54000);
  await page.fill("#f-leisure", "9000");
  await submit();
  const st = await lastStatus();
  check("现金流支出大于收入时给出缺口预警", parseAmount(await textOf("#cf-net")) === -3000 && st.cls.includes("danger") && st.text.includes("36,000"), st.text.slice(0, 80));
  await page.fill("#f-salary", "0");
  await page.fill("#f-sideIncome", "0");
  await page.fill("#f-investmentIncome", "0");
  await page.fill("#f-otherIncome", "0");
  await submit();
  check("现金流收入为 0 时储蓄率显示 — 并提示", (await textOf("#cf-rate")) === "—" && (await lastStatus()).text.includes("收入"));
  await openTool("cash-flow");
  await page.fill("#f-salary", "25000");
  await submit();
  check("现金流保存后可恢复", (await reloadAndValue("#f-salary")) === "25000");
  await testClear("cash-flow", "#f-salary", "18000");
  await expectError("cash-flow", "salary", "-1", "现金流收入为负数");
  await expectError("cash-flow", "salary", "", "现金流收入留空");
}

// 6.3 家庭预算规划器
await openTool("budget-planner");
{
  check("预算规划器默认储蓄率 20.0%", (await textOf("#bp-rate")) === "20.0%");
  check("预算规划器默认建议储蓄 ¥4,000", parseAmount(await textOf("#bp-rec-savings")) === 4000);
  check("预算规划器默认三类已全部分配", (await textOf("#bp-unallocated")) === "已全部分配");
  await page.fill("#f-flexible", "7000");
  await submit();
  check("预算规划器超支时给出红色预警", (await lastStatus()).cls.includes("danger") && (await textOf("#bp-unallocated")).includes("超支"));
  await page.fill("#f-flexible", "4000");
  await page.fill("#f-savings", "5000");
  await submit();
  check("预算规划器未分配金额正确（未分配 ¥1,000 且提示补充储蓄）", parseAmount(await textOf("#bp-unallocated")) === 1000 && (await lastStatus()).text.includes("1,000") && (await lastStatus()).text.includes("未分配"), `${await textOf("#bp-unallocated")} / ${(await lastStatus()).text}`);
  await openTool("budget-planner");
  await page.fill("#f-savings", "5000");
  await submit();
  check("预算规划器保存后可恢复", (await reloadAndValue("#f-savings")) === "5000");
  await testClear("budget-planner", "#f-income", "20000");
  await expectError("budget-planner", "income", "0", "预算税后收入为 0");
  await expectError("budget-planner", "essential", "-10", "预算必要支出为负");
}

// 6.4 应急储备金计算器
await openTool("emergency-fund");
{
  check("应急金目标 = 8000 × 6 = ¥48,000", parseAmount(await textOf("#ef-target")) === 48000);
  check("应急金缺口 = ¥28,000", parseAmount(await textOf("#ef-gap")) === 28000);
  check("应急金当前覆盖 2.5 个月", (await textOf("#ef-covered")) === "2.5 个月");
  check("应急金进度 41.7%", (await textOf("#ef-progress")) === "41.7%");
  check("应急金预计达标 10 个月", (await textOf("#ef-months")) === "10 个月");
  check("应急金达标状态含预计年月", (await lastStatus()).text.includes("2027 年 10 月"), (await lastStatus()).text);
  await page.fill("#f-monthlySaving", "0");
  await submit();
  check("应急金每月可存为 0 时达标时间显示 —", (await textOf("#ef-months")) === "—" && (await lastStatus()).cls.includes("warn"));
  await page.fill("#f-currentSavings", "60000");
  await page.fill("#f-monthlySaving", "3000");
  await submit();
  check("应急金超额时缺口为 ¥0 并提示已达标", parseAmount(await textOf("#ef-gap")) === 0 && (await lastStatus()).cls.includes("good"));
  await openTool("emergency-fund");
  await page.fill("#f-monthlyEssentials", "10000").catch(() => {});
  await page.fill("#f-monthlyEssential", "10000");
  await submit();
  check("应急金保存后可恢复并重算目标（¥60,000）", (await reloadAndValue("#f-monthlyEssential")) === "10000" && parseAmount(await textOf("#ef-target")) === 60000);
  await testClear("emergency-fund", "#f-monthlyEssential", "8000");
  await expectError("emergency-fund", "targetMonths", "2.5", "应急金保障月数为小数");
  await expectError("emergency-fund", "targetMonths", "30", "应急金保障月数超过上限");
  await expectError("emergency-fund", "monthlyEssential", "0", "应急金必要支出为 0");
}

// 6.5 子女教育费用规划器
await openTool("education-planner");
{
  const monthly = parseAmount(await textOf("#ep-monthly"));
  const expectedMonthly = (() => {
    const infl = 0.03, r = 0.04, n = 12, k = 4, cost = 30000, saved = 20000;
    const ff = cost * Math.pow(1 + infl, n);
    const ratio = (1 + infl) / (1 + r);
    const need = ff * ((1 - Math.pow(ratio, k)) / (1 - ratio));
    const gap = need - saved * Math.pow(1 + r, n);
    const i = Math.pow(1 + r, 1 / 12) - 1;
    return (gap * i) / (Math.pow(1 + i, n * 12) - 1);
  })();
  check("教育金默认每月需存金额与独立公式一致（约 ¥740–760）", rel(monthly, expectedMonthly) < 0.02, `${monthly} vs ${expectedMonthly.toFixed(1)}`);
  const firstYear = parseAmount(await textOf("#ep-first-year"));
  check("教育金首年费用按 3% 通胀 12 年约 4.28 万元", rel(firstYear, 42773) < 0.02, String(firstYear));
  await page.fill("#f-currentSaved", "500000");
  await submit();
  check("教育金储备充足时每月需存 ¥0", parseAmount(await textOf("#ep-monthly")) === 0 && parseAmount(await textOf("#ep-gap")) === 0 && (await lastStatus()).cls.includes("good"));
  await page.fill("#f-annualReturn", "0");
  await page.fill("#f-inflation", "0");
  await page.fill("#f-currentSaved", "0");
  await page.fill("#f-currentCost", "30000");
  await page.fill("#f-yearsToCollege", "10");
  await page.fill("#f-studyYears", "4");
  await submit();
  check("教育金 0 收益 0 通胀边界计算正确（总需求 12 万，每月 1,000 元）", parseAmount(await textOf("#ep-gap")) === 120000 && rel(parseAmount(await textOf("#ep-monthly")), 1000) < 0.01, `${await textOf("#ep-gap")} / ${await textOf("#ep-monthly")}`);
  await openTool("education-planner");
  await page.fill("#f-yearsToCollege", "14");
  await submit();
  check("教育金保存后可恢复", (await reloadAndValue("#f-yearsToCollege")) === "14");
  await testClear("education-planner", "#f-yearsToCollege", "12");
  await expectError("education-planner", "yearsToCollege", "0", "教育金距上大学 0 年");
  await expectError("education-planner", "annualReturn", "20", "教育金收益率超过上限");
  await expectError("education-planner", "childAge", "25", "教育金孩子年龄超出范围");
}

// 6.6 长期储蓄与复利计算器
await openTool("compound-interest");
{
  const fv = parseAmount(await textOf("#ci-fv"));
  const r = 0.045 / 12, n = 240;
  const expectedFv = 50000 * Math.pow(1 + r, n) + 2000 * ((Math.pow(1 + r, n) - 1) / r);
  check("复利默认终值与独立公式一致（约 89.8 万元）", rel(fv, expectedFv) < 0.02, `${fv} vs ${expectedFv.toFixed(0)}`);
  check("复利累计投入 53.0 万元", rel(parseAmount(await textOf("#ci-contrib")), 530000) < 0.01);
  const real = parseAmount(await textOf("#ci-real"));
  check("复利扣除 2.5% 通胀后的购买力与公式一致", rel(real, expectedFv / Math.pow(1.025, 20)) < 0.02, String(real));
  await page.fill("#f-annualReturn", "0");
  await submit();
  check("复利收益率为 0 的边界：终值 = 本金 + 投入（53 万）", parseAmount(await textOf("#ci-fv")) === 530000 && parseAmount(await textOf("#ci-growth")) === 0, await textOf("#ci-fv"));
  await page.fill("#f-annualReturn", "5");
  await page.fill("#f-monthly", "0");
  await page.fill("#f-principal", "100000");
  await page.fill("#f-years", "10");
  await page.fill("#f-inflation", "0");
  await submit();
  const fv2 = parseAmount(await textOf("#ci-fv"));
  check("复利定投为 0 时的边界（10 万 × 1.05^10 ≈ 16.29 万）", rel(fv2, 100000 * Math.pow(1 + 0.05 / 12, 120)) < 0.02, String(fv2));
  await openTool("compound-interest");
  await page.fill("#f-monthly", "3000");
  await submit();
  check("复利保存后可恢复", (await reloadAndValue("#f-monthly")) === "3000");
  await testClear("compound-interest", "#f-monthly", "2000");
  await expectError("compound-interest", "years", "0", "复利年限为 0");
  await expectError("compound-interest", "annualReturn", "30", "复利收益率 30% 超出上限");
  await expectError("compound-interest", "principal", "-1", "复利本金为负");
}

// 6.7 退休规划计算器
await openTool("retirement-planner");
{
  const gap = parseAmount(await textOf("#rp-gap"));
  const expected = (() => {
    const cur = 32, ret = 60, life = 85, savings = 100000, monthly = 3000, expense = 6000, infl = 0.025, pre = 0.045, post = 0.035;
    const yrs = ret - cur, retYrs = life - ret;
    const rPre = pre / 12, n = yrs * 12;
    const fv = savings * Math.pow(1 + rPre, n) + monthly * ((Math.pow(1 + rPre, n) - 1) / rPre);
    const firstYear = expense * 12 * Math.pow(1 + infl, yrs);
    const realPost = (1 + post) / (1 + infl) - 1;
    const need = firstYear * ((1 - Math.pow(1 + realPost, -retYrs)) / realPost);
    return { gap: need - fv, fv, need };
  })();
  check("退休缺口与独立公式一致（约 80 万元）", rel(gap, expected.gap) < 0.03, `${gap} vs ${expected.gap.toFixed(0)}`);
  check("退休所需资金约 317 万元", rel(parseAmount(await textOf("#rp-need")), expected.need) < 0.03, await textOf("#rp-need"));
  check("退休后生活年数 25 年", (await textOf("#rp-retire-years")) === "25 年");
  await page.fill("#f-monthlySaving", "30000");
  await submit();
  check("退休储蓄充足时显示无缺口且不再追加", (await textOf("#rp-gap")) === "无缺口" && parseAmount(await textOf("#rp-additional")) === 0 && (await lastStatus()).cls.includes("good"));
  await openTool("retirement-planner");
  await page.fill("#f-retireAge", "30");
  await submit();
  check("退休年龄小于当前年龄时校验失败", (await textOf('[data-error-for="retireAge"]')).includes("必须大于"));
  await page.fill("#f-retireAge", "60");
  await page.fill("#f-lifeExpectancy", "55");
  await submit();
  check("预期寿命小于退休年龄时校验失败", (await textOf('[data-error-for="lifeExpectancy"]')).includes("必须大于"));
  await openTool("retirement-planner");
  await page.fill("#f-retireAge", "63");
  await submit();
  check("退休规划保存后可恢复", (await reloadAndValue("#f-retireAge")) === "63");
  await testClear("retirement-planner", "#f-retireAge", "60");
  await expectError("retirement-planner", "monthlyExpense", "0", "退休月支出为 0");
  await expectError("retirement-planner", "inflation", "12", "退休通胀率超出上限");
}

// 6.8 家庭财务健康检查
await openTool("financial-health");
{
  await submit();
  const st0 = await lastStatus();
  check("健康检查未作答时提示剩余题数", st0.text.includes("还有 8 题") && (await page.locator(".quiz-item.field-error").count()) === 8, st0.text);
  check("健康检查未作答不保存", !(await storageHas("financial-health")));
  for (let q = 1; q <= 8; q += 1) {
    await page.locator(`.quiz-item[data-question="q${q}"] label`).nth(0).click();
  }
  await submit();
  check("健康检查全选最优得 100 分", (await textOf("#fh-score")) === "100" && (await textOf("#fh-grade")) === "财务稳健");
  check("健康检查 100 分环形进度偏移为 0", (await page.locator("#fh-ring").getAttribute("stroke-dashoffset")) === "0.00");
  await page.locator('.quiz-item[data-question="q1"] label').nth(2).click();
  await page.locator('.quiz-item[data-question="q4"] label').nth(1).click();
  await submit();
  check("健康检查混合答案得分正确（13/16 → 81 分）", (await textOf("#fh-score")) === "81" && (await textOf("#fh-summary")).includes("财务稳健"), `${await textOf("#fh-score")} / ${await textOf("#fh-summary")}`);
  const advice = await textOf("#fh-advice");
  check("健康检查给出针对未满分的改进建议", advice.includes("应急储备金") && advice.includes("补齐家庭保障"), advice.slice(0, 60));
  check("健康检查保存到 localStorage", await storageHas("financial-health"));
  await page.reload({ waitUntil: "load" });
  check("健康检查刷新后恢复答案与评分", (await textOf("#fh-score")) === "81" && (await page.locator('input[name="q1"][value="0"]').isChecked()));
  await page.click("[data-clear]");
  check("健康检查清空后重置评分与本地记录", !(await storageHas("financial-health")) && (await textOf("#fh-score")) === "—" && (await page.locator('input[name="q1"]:checked').count()) === 0);
  await page.locator('.quiz-item[data-question="q1"] label').nth(2).click();
  for (let q = 2; q <= 8; q += 1) await page.locator(`.quiz-item[data-question="q${q}"] label`).nth(2).click();
  await submit();
  check("健康检查全选最差得 0 分并提示优先改善", (await textOf("#fh-score")) === "0" && (await lastStatus()).cls.includes("danger"), await textOf("#fh-grade"));
}

// 6.9 财富传承清单
await openTool("legacy-checklist");
{
  check("传承清单共 18 项、4 组", (await page.locator('.check-item input[type="checkbox"]').count()) === 18 && (await page.locator(".check-group-title").count()) === 4);
  check("传承清单初始进度 0%", (await textOf("#lc-progress")) === "0%" && (await textOf("#lc-done")) === "0 项");
  check("传承清单页面不含任何文本输入框", (await page.locator('#toolForm input[type="text"], #toolForm input[type="number"], #toolForm input[type="email"], #toolForm input[type="tel"]').count()) === 0);
  const boxes = page.locator('.check-item input[type="checkbox"]');
  await boxes.nth(0).check();
  await boxes.nth(1).check();
  await boxes.nth(5).check();
  check("传承清单勾选 3 项进度 17%", (await textOf("#lc-progress")) === "17%" && (await textOf("#lc-done")) === "3 项" && (await textOf("#lc-todo")) === "15 项");
  check("传承清单自动保存到 localStorage", await storageHas("legacy-checklist"));
  await page.reload({ waitUntil: "load" });
  check("传承清单刷新后恢复勾选进度", (await textOf("#lc-progress")) === "17%" && (await boxes.nth(5).isChecked()));
  await page.click("[data-clear]");
  check("传承清单清空后进度归零并删除本地记录", !(await storageHas("legacy-checklist")) && (await textOf("#lc-progress")) === "0%" && (await boxes.nth(0).isChecked()) === false);
}

/* ------------------------------------------------------------------ */
section("7. 工具方法论与隐私声明");
for (const slug of ["balance-sheet", "cash-flow", "budget-planner", "emergency-fund", "education-planner", "compound-interest", "retirement-planner", "financial-health", "legacy-checklist"]) {
  await page.goto(`${BASE}/tools/${slug}/`, { waitUntil: "load" });
  const t = await page.textContent("main");
  const okAll = t.includes("计算方法") && t.includes("重要假设与局限") && t.includes("输入校验与边界条件") && t.includes("隐私与本地存储") && t.includes("localStorage") && t.includes("不构成投资、税务、法律或保险建议");
  check(`工具 ${slug} 具备公式、假设、边界、隐私说明与免责声明`, okAll);
}

/* ------------------------------------------------------------------ */
section("8. 运行时资源与控制台汇总");
check("全站无 console.error", consoleErrors.length === 0, consoleErrors.slice(0, 5).join(" | "));
check("全站无未捕获 JS 异常", pageErrors.length === 0, pageErrors.slice(0, 5).join(" | "));
check("全站无失败请求或 4xx/5xx 资源", failedRequests.length === 0, failedRequests.slice(0, 5).join(" | "));
check("页面未发起任何外部域名请求", externalRequests.length === 0, [...new Set(externalRequests)].slice(0, 5).join(" | "));

await browser.close();
server.close();

results.finishedAt = new Date().toISOString();
results.total = results.passed + results.failed.length;
const reportDir = path.join(ROOT, "docs", "acceptance");
fs.mkdirSync(reportDir, { recursive: true });
fs.writeFileSync(path.join(reportDir, "verify-report.json"), JSON.stringify(results, null, 2), "utf8");
console.log(`\n浏览器验收完成：通过 ${results.passed} 项，失败 ${results.failed.length} 项（共 ${results.total} 项）。`);
if (results.failed.length) {
  console.log("失败项：\n - " + results.failed.join("\n - "));
  process.exit(1);
}
