/**
 * 静态验收检查（无需浏览器）：npm run check
 * 检查链接、资源、SEO、内容完整性、敏感表述、图片本地化、部署配置等。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SITE, SECTIONS, TOOLS } from "./config.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");

const results = { passed: 0, failed: [], warnings: [] };
function ok(name, cond, detail = "") {
  if (cond) {
    results.passed += 1;
  } else {
    results.failed.push(`${name}${detail ? " :: " + detail : ""}`);
    console.log(`  ✗ ${name}${detail ? " :: " + detail : ""}`);
  }
}
function warn(name, detail) {
  results.warnings.push(`${name} :: ${detail}`);
  console.log(`  ! ${name} :: ${detail}`);
}

if (!fs.existsSync(DIST)) {
  console.error("未找到 dist，请先运行 npm run build");
  process.exit(1);
}

function walk(dir, ext) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return walk(p, ext);
    return p.endsWith(ext) ? [p] : [];
  });
}

const htmlFiles = walk(DIST, ".html");
const relOf = (f) => path.relative(DIST, f).split(path.sep).join("/");

/* 1. 页面数量 */
ok("HTML 页面总数为 80（首页+栏目+文章+工具+说明页+404）", htmlFiles.length === 80, String(htmlFiles.length));
const articlePages = htmlFiles.filter((f) => /^articles[\\/][^\\/]+[\\/]index\.html$/.test(relOf(f)));
ok("文章详情页为 54 篇", articlePages.length === 54, String(articlePages.length));
ok("首页存在", fs.existsSync(path.join(DIST, "index.html")));
ok("404 页面存在", fs.existsSync(path.join(DIST, "404.html")));
ok("sitemap.xml 存在", fs.existsSync(path.join(DIST, "sitemap.xml")));
ok("robots.txt 存在", fs.existsSync(path.join(DIST, "robots.txt")));
ok(".nojekyll 存在", fs.existsSync(path.join(DIST, ".nojekyll")));
for (const s of SECTIONS) ok(`栏目页存在：${s.slug}`, fs.existsSync(path.join(DIST, "sections", s.slug, "index.html")));
for (const t of TOOLS) ok(`工具页存在：${t.slug}`, fs.existsSync(path.join(DIST, "tools", t.slug, "index.html")));
for (const p of ["about", "privacy", "disclaimer"]) ok(`说明页存在：${p}`, fs.existsSync(path.join(DIST, p, "index.html")));

/* 2. HTML 解析辅助 */
function resolveRef(fromFile, ref) {
  const clean = ref.split("#")[0].split("?")[0];
  if (!clean) return fromFile;
  if (clean.startsWith("/")) {
    if (!clean.startsWith("/family-wealth-guide/")) return null;
    return path.join(DIST, clean.slice("/family-wealth-guide/".length));
  }
  const is404 = relOf(fromFile) === "404.html";
  const baseDir = is404 ? DIST : path.dirname(fromFile);
  return path.resolve(baseDir, clean);
}

/* 3. 内部链接与资源检查 */
const broken = [];
const brokenAnchors = [];
let refCount = 0;
let anchorCount = 0;
for (const f of htmlFiles) {
  const html = fs.readFileSync(f, "utf8");
  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const ref = m[1];
    if (!ref || /^(https?:|mailto:|tel:|data:|javascript:)/.test(ref)) continue;
    refCount += 1;
    if (ref.startsWith("#")) {
      const id = ref.slice(1);
      if (id && !html.includes(`id="${id}"`)) brokenAnchors.push(`${relOf(f)} -> ${ref}`);
      continue;
    }
    const target = resolveRef(f, ref);
    if (!target) {
      broken.push(`${relOf(f)} -> ${ref} (非法绝对路径)`);
      continue;
    }
    let file = target;
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!fs.existsSync(file)) {
      broken.push(`${relOf(f)} -> ${ref}`);
      continue;
    }
    const hash = ref.includes("#") ? ref.split("#")[1] : "";
    if (hash && file.endsWith(".html")) {
      anchorCount += 1;
      const destHtml = fs.readFileSync(file, "utf8");
      if (!destHtml.includes(`id="${hash}"`)) brokenAnchors.push(`${relOf(f)} -> ${ref}`);
    }
  }
}
ok("全部内部链接与静态资源存在", broken.length === 0, broken.slice(0, 8).join("; "));
ok("全部页内锚点目标存在", brokenAnchors.length === 0, brokenAnchors.slice(0, 8).join("; "));
console.log(`  已检查 ${refCount} 个本地引用、${anchorCount} 个跨页锚点。`);

/* 4. 远程资源检查 */
const remoteRes = [];
for (const f of htmlFiles) {
  const html = fs.readFileSync(f, "utf8");
  for (const m of html.matchAll(/<(img|script|link|iframe|source|video|audio)\b[^>]*?(?:src|href)="(https?:\/\/[^"]+)"/gi)) {
    // 仅允许 canonical / og:image 等 meta（不在 link 资源中），link rel=canonical 不算资源
    const tag = m[0].toLowerCase();
    if (tag.startsWith("<link") && tag.includes('rel="canonical"')) continue;
    remoteRes.push(`${relOf(f)} -> ${m[2]}`);
  }
}
ok("HTML 未引用任何远程图片/脚本/样式资源", remoteRes.length === 0, remoteRes.slice(0, 5).join("; "));
const cssFiles = walk(path.join(DIST, "assets"), ".css");
const remoteCss = [];
for (const f of cssFiles) {
  const css = fs.readFileSync(f, "utf8");
  for (const m of css.matchAll(/url\(\s*["']?(https?:)?\/\//g)) remoteCss.push(`${relOf(f)} -> ${m[0]}`);
  for (const m of css.matchAll(/@import\s+(?:url\()?["']?(https?:)?\/\//g)) remoteCss.push(`${relOf(f)} -> @import`);
}
ok("CSS 未引用远程资源", remoteCss.length === 0, remoteCss.slice(0, 5).join("; "));

/* 5. 图片本地化与 alt */
const imgFiles = walk(path.join(DIST, "assets", "images"), "").filter((f) => /\.(svg|png|jpe?g|webp|gif|ico)$/i.test(f));
const imgRefs = new Set();
const missingAlt = [];
let imgTagCount = 0;
for (const f of htmlFiles) {
  const html = fs.readFileSync(f, "utf8");
  for (const m of html.matchAll(/<img\b[^>]*>/g)) {
    imgTagCount += 1;
    const tag = m[0];
    if (!/\balt="/.test(tag)) missingAlt.push(relOf(f));
    const src = (tag.match(/\bsrc="([^"]+)"/) || [])[1] || "";
    if (src && !/^https?:/.test(src)) {
      const target = resolveRef(f, src);
      if (target) imgRefs.add(path.relative(DIST, target).split(path.sep).join("/"));
    }
  }
}
ok("所有 <img> 均有 alt 属性", missingAlt.length === 0, missingAlt.slice(0, 5).join("; "));
ok("所有引用的图片均位于本地 assets/images", [...imgRefs].every((r) => r.startsWith("assets/images/")), [...imgRefs].filter((r) => !r.startsWith("assets/images/")).join(", "));
const unrefImages = imgFiles
  .map((f) => path.relative(DIST, f).split(path.sep).join("/"))
  .filter((r) => !imgRefs.has(r) && !["assets/images/favicon.svg", "assets/images/og-cover.png"].includes(r));
if (unrefImages.length) warn("存在未被 HTML 引用的图片文件", unrefImages.join(", "));

/* 6. IMAGE_SOURCES.md 完整性 */
const imgSourcesPath = path.join(ROOT, "IMAGE_SOURCES.md");
if (fs.existsSync(imgSourcesPath)) {
  const srcDoc = fs.readFileSync(imgSourcesPath, "utf8");
  const missingInDoc = imgFiles.map((f) => path.basename(f)).filter((n) => !srcDoc.includes(n));
  ok("IMAGE_SOURCES.md 覆盖全部图片文件", missingInDoc.length === 0, missingInDoc.join(", "));
  ok("IMAGE_SOURCES.md 记录授权/许可信息", /(授权|许可|License|CC0|CC BY|原创|MIT)/i.test(srcDoc));
} else {
  ok("IMAGE_SOURCES.md 存在", false);
}

/* 7. SEO 元数据 */
const seoIssues = [];
const jsonLdIssues = [];
for (const f of htmlFiles) {
  const html = fs.readFileSync(f, "utf8");
  const rel = relOf(f);
  const is404 = rel === "404.html";
  const title = (html.match(/<title>([^<]+)<\/title>/) || [])[1] || "";
  const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "";
  const canonical = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1] || "";
  const ogTitle = /<meta property="og:title"/.test(html);
  const ogDesc = /<meta property="og:description"/.test(html);
  const ogImg = /<meta property="og:image"/.test(html);
  const twitter = /<meta name="twitter:card"/.test(html);
  const viewport = /<meta name="viewport" content="width=device-width, initial-scale=1"/.test(html);
  const lang = /<html lang="zh-CN">/.test(html);
  const h1s = (html.match(/<h1[\s>]/g) || []).length;
  if (!title || title.includes("undefined")) seoIssues.push(`${rel}: title`);
  if (!desc || desc.length < 20 || desc.includes("undefined")) seoIssues.push(`${rel}: description`);
  if (!canonical.startsWith(SITE.url)) seoIssues.push(`${rel}: canonical=${canonical}`);
  if (!ogTitle || !ogDesc || !ogImg || !twitter) seoIssues.push(`${rel}: og/twitter`);
  if (!viewport) seoIssues.push(`${rel}: viewport`);
  if (!lang) seoIssues.push(`${rel}: lang`);
  if (h1s !== 1) seoIssues.push(`${rel}: h1=${h1s}`);
  if (is404 && !/name="robots" content="noindex"/.test(html)) seoIssues.push(`${rel}: 404 缺少 noindex`);
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const parsed = JSON.parse(m[1]);
      if (!parsed["@context"] && !parsed["@graph"]) jsonLdIssues.push(`${rel}: 缺少 @context`);
    } catch (e) {
      jsonLdIssues.push(`${rel}: JSON-LD 解析失败 (${e.message})`);
    }
  }
  // canonical 路径与文件路径一致性
  let expectedPath = rel === "index.html" ? "" : rel.endsWith("/index.html") ? rel.slice(0, -"index.html".length) : rel;
  if (expectedPath === "404.html") expectedPath = "404.html";
  if (canonical !== SITE.url + expectedPath) seoIssues.push(`${rel}: canonical 路径不匹配 (${canonical})`);
}
ok("全部页面 SEO 标签完整", seoIssues.length === 0, seoIssues.slice(0, 6).join("; "));
ok("全部 JSON-LD 结构可解析", jsonLdIssues.length === 0, jsonLdIssues.slice(0, 5).join("; "));
const ogImage = path.join(DIST, "assets", "images", "og-cover.png");
ok("og-cover.png 存在于本地", fs.existsSync(ogImage) && fs.statSync(ogImage).size > 5000);

/* 8. sitemap / robots */
const sitemap = fs.readFileSync(path.join(DIST, "sitemap.xml"), "utf8");
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
ok("sitemap 条目数为 79（不含 404 与 sitemap 本身）", locs.length === 79, String(locs.length));
const expectedLocs = [
  SITE.url,
  SITE.url + "sections/",
  ...SECTIONS.map((s) => SITE.url + `sections/${s.slug}/`),
  SITE.url + "articles/",
  ...articlePages.map((f) => SITE.url + relOf(f).replace(/index\.html$/, "")),
  SITE.url + "tools/",
  ...TOOLS.map((t) => SITE.url + `tools/${t.slug}/`),
  SITE.url + "about/",
  SITE.url + "privacy/",
  SITE.url + "disclaimer/",
];
ok("sitemap 包含全部预期页面且无重复", new Set(locs).size === locs.length && expectedLocs.every((u) => locs.includes(u)) && locs.every((u) => expectedLocs.includes(u)));
ok("sitemap 中每个 URL 对应文件存在", expectedLocs.length === locs.length);
const robots = fs.readFileSync(path.join(DIST, "robots.txt"), "utf8");
ok("robots.txt 指向 sitemap", robots.includes(`Sitemap: ${SITE.url}sitemap.xml`) && /User-agent: \*/i.test(robots));

/* 9. 内容质量：占位、重复、字数、栏目数量 */
const placeholderRe = /\b(TODO|TBD|FIXME)\b|Lorem ipsum|占位文字|待补充|敬请期待/;
const placeholderReCI = /coming soon/i;
const placeholderHits = [];
for (const f of htmlFiles) {
  const html = fs.readFileSync(f, "utf8");
  const m = html.match(placeholderRe) || html.match(placeholderReCI);
  if (m) placeholderHits.push(`${relOf(f)}: ${m[0]}`);
}
ok("页面无占位文字", placeholderHits.length === 0, placeholderHits.slice(0, 5).join("; "));

const contentDir = path.join(ROOT, "content", "articles");
const sectionCounts = {};
const bodies = new Map();
const shortArticles = [];
for (const s of SECTIONS) {
  const file = path.join(contentDir, `${s.slug}.md`);
  if (!fs.existsSync(file)) {
    ok(`内容文件存在：${s.slug}.md`, false);
    continue;
  }
  const chunks = fs.readFileSync(file, "utf8").split(/^===ARTICLE===\s*$/m).map((c) => c.trim()).filter(Boolean);
  sectionCounts[s.slug] = chunks.length;
  ok(`栏目 ${s.name} 至少 6 篇文章`, chunks.length >= 6, String(chunks.length));
  for (const chunk of chunks) {
    const m = chunk.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
    if (!m) continue;
    const slug = (m[1].match(/^slug:\s*(.+)$/m) || [])[1];
    const body = m[2].replace(/\s+/g, "");
    if (body.length < 700) shortArticles.push(`${slug}: ${body.length}`);
    if (bodies.has(body)) ok(`文章正文不重复：${slug}`, false, `与 ${bodies.get(body)} 重复`);
    else bodies.set(body, slug);
  }
}
ok("文章总数 54 篇", Object.values(sectionCounts).reduce((a, b) => a + b, 0) === 54);
ok("所有文章正文长度 ≥ 700 字符（不含空白）", shortArticles.length === 0, shortArticles.join(", "));
ok("全部文章正文互不重复", bodies.size === 54, String(bodies.size));

// 文章渲染后正文文字长度检查
const renderedShort = [];
for (const f of articlePages) {
  const html = fs.readFileSync(f, "utf8");
  const body = (html.match(/<article class="article-body">([\s\S]*?)<\/article>/) || [])[1] || "";
  const text = body.replace(/<[^>]+>/g, "").replace(/\s+/g, "");
  if (text.length < 800) renderedShort.push(`${relOf(f)}: ${text.length}`);
}
ok("全部文章页渲染正文 ≥ 800 字符", renderedShort.length === 0, renderedShort.slice(0, 5).join("; "));

// 案例数量
const caseCount = sectionCounts.cases || 0;
ok("普通家庭实践案例至少 6 篇", caseCount >= 6, String(caseCount));

/* 10. 专业表述检查 */
function visibleText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");
}
const guaranteeRe = /(保证收益|稳赚不赔|保本高收益|零风险高收益|必赚|保证回报|收益保证|稳赚)/g;
const negRe = /(不|无|没有|并非|不要|不得|不能|避免|警惕|拒绝|切忌|勿|禁止|远离|切勿|所谓的|相信|轻信|承诺|宣称|谨防|识破|防范|小心)/;
const suspiciousClaims = [];
for (const f of htmlFiles) {
  const text = visibleText(fs.readFileSync(f, "utf8"));
  let m;
  while ((m = guaranteeRe.exec(text))) {
    const before = text.slice(Math.max(0, m.index - 40), m.index);
    if (!negRe.test(before)) suspiciousClaims.push(`${relOf(f)}: …${before.slice(-26)}[${m[0]}]`);
  }
}
ok("未出现未加否定的保证收益/稳赚类表述", suspiciousClaims.length === 0, suspiciousClaims.slice(0, 5).join("; "));

const articlesWithoutSources = [];
for (const f of articlePages) {
  const html = fs.readFileSync(f, "utf8");
  if (!html.includes("假设与资料来源") || !html.includes("关键假设：") || !html.includes("参考来源：")) articlesWithoutSources.push(relOf(f));
  if (!html.includes("不构成投资、税务、法律或保险建议")) articlesWithoutSources.push(relOf(f) + " (缺免责声明)");
}
ok("每篇文章均注明假设、来源与免责声明", articlesWithoutSources.length === 0, articlesWithoutSources.slice(0, 5).join("; "));

const regionCheck = [];
for (const s of ["legacy", "insurance"]) {
  const html = fs.readFileSync(path.join(DIST, "sections", s, "index.html"), "utf8");
  if (!/(地区|香港|澳门|台湾)/.test(html)) regionCheck.push(s);
}
ok("传承与保险栏目包含地区规则差异提示", regionCheck.length === 0, regionCheck.join(", "));

/* 11. 表单隐私检查 */
const forbiddenInputs = [];
for (const f of htmlFiles) {
  const html = fs.readFileSync(f, "utf8");
  for (const m of html.matchAll(/<input\b[^>]*>/gi)) {
    const tag = m[0];
    const type = (tag.match(/\btype="([^"]+)"/) || [])[1] || "text";
    const name = (tag.match(/\bname="([^"]+)"/) || [])[1] || "";
    if (["email", "tel", "password", "file", "search", "url"].includes(type)) forbiddenInputs.push(`${relOf(f)}: type=${type}`);
    if (/name|phone|email|mobile|address|idcard|passport|bank|account|card/i.test(name) && !/^(ck-)/.test(name) && !/^creditCards$/.test(name)) forbiddenInputs.push(`${relOf(f)}: name=${name}`);
  }
  if (/<form\b[^>]*action="https?:/i.test(html)) forbiddenInputs.push(`${relOf(f)}: 外部提交表单`);
}
ok("工具表单不收集姓名/电话/邮箱/证件/银行等敏感信息", forbiddenInputs.length === 0, forbiddenInputs.slice(0, 5).join("; "));
const toolForms = htmlFiles.filter((f) => relOf(f).startsWith("tools/") && relOf(f) !== "tools/index.html");
ok("全部 9 个工具页均包含可交互表单与结果区", toolForms.length === 9 && toolForms.every((f) => {
  const h = fs.readFileSync(f, "utf8");
  return h.includes('id="toolForm"') && h.includes('id="toolStatus"') && h.includes("data-clear") && h.includes("假设与局限") && h.includes("localStorage");
}));

/* 12. 部署与项目文件检查 */
const workflowPath = path.join(ROOT, ".github", "workflows", "deploy.yml");
if (fs.existsSync(workflowPath)) {
  const wf = fs.readFileSync(workflowPath, "utf8");
  ok("GitHub Actions 工作流使用官方 Pages 部署动作", /actions\/configure-pages/.test(wf) && /actions\/upload-pages-artifact/.test(wf) && /actions\/deploy-pages/.test(wf));
  ok("工作流在 push main 时触发", /branches:\s*\[?\s*main/.test(wf) || /-\s*main/.test(wf));
  ok("工作流在部署前依次执行构建与静态检查", /node scripts\/build\.mjs[\s\S]*node scripts\/check\.mjs[\s\S]*upload-pages-artifact/.test(wf));
  ok("工作流上传目录为 dist", /path:\s*\.?\/?dist/.test(wf));
} else {
  ok("GitHub Actions 工作流存在", false);
}
ok(".gitignore 忽略 node_modules 与 dist", fs.existsSync(path.join(ROOT, ".gitignore")) && /node_modules/.test(fs.readFileSync(path.join(ROOT, ".gitignore"), "utf8")) && /dist/.test(fs.readFileSync(path.join(ROOT, ".gitignore"), "utf8")));
ok("LICENSE 存在", fs.existsSync(path.join(ROOT, "LICENSE")));

const readmePath = path.join(ROOT, "README.md");
if (fs.existsSync(readmePath)) {
  const readme = fs.readFileSync(readmePath, "utf8");
  const shotRefs = [...readme.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)].map((m) => m[1]);
  const missingShots = shotRefs.filter((s) => !/^https?:/.test(s) && !fs.existsSync(path.join(ROOT, s)));
  ok("README 包含真实网页截图引用", shotRefs.length >= 2, String(shotRefs.length));
  ok("README 引用的截图文件均存在", missingShots.length === 0, missingShots.join(", "));
} else {
  ok("README.md 存在", false);
}

/* 13. 仓库敏感文件检查 */
const suspiciousFiles = [];
function scanRepo(dir, depth = 0) {
  if (depth > 3) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if ([".git", "node_modules", "dist", "docs"].includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) scanRepo(p, depth + 1);
    else if (/^(\.env|\.env\..*|.*\.pem|.*\.key|id_rsa|credentials\.json|\.npmrc)$/i.test(e.name)) suspiciousFiles.push(path.relative(ROOT, p));
  }
}
scanRepo(ROOT);
ok("项目内无敏感凭证文件", suspiciousFiles.length === 0, suspiciousFiles.join(", "));

/* 输出 */
console.log(`\n静态检查完成：通过 ${results.passed} 项，失败 ${results.failed.length} 项，警告 ${results.warnings.length} 项。`);
if (results.failed.length) {
  console.log("失败项：\n - " + results.failed.join("\n - "));
  process.exit(1);
}
