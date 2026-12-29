/**
 * 生成 OG 分享图与 README 真实网页截图：npm run screenshots
 * 运行前需先执行 npm run build
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { startServer, PREFIX } from "./serve.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SHOTS = path.join(ROOT, "docs", "screenshots");
const ASSETS = path.join(ROOT, "assets", "images");
fs.mkdirSync(SHOTS, { recursive: true });
fs.mkdirSync(ASSETS, { recursive: true });

const PORT = 4174;
const BASE = `http://127.0.0.1:${PORT}${PREFIX}`;
const LOCAL_CHROME = path.join(process.env.LOCALAPPDATA || "", "ms-playwright", "chromium-1255", "chrome-win64", "chrome.exe");
const server = await startServer(PORT);
const browser = await chromium.launch({ executablePath: fs.existsSync(LOCAL_CHROME) ? LOCAL_CHROME : undefined, headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "zh-CN", deviceScaleFactor: 1 });
const page = await context.newPage();

/* 1. OG 分享图 1200×630（使用本地资源，不依赖外网） */
await page.setViewportSize({ width: 1200, height: 630 });
await page.setContent(`<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0}
  body{width:1200px;height:630px;background:#143d31;color:#f6efe1;font-family:"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif;overflow:hidden;position:relative}
  .bg{position:absolute;inset:0;background:radial-gradient(circle at 88% 12%,rgba(226,178,100,.28),transparent 45%),radial-gradient(circle at 8% 92%,rgba(110,168,135,.22),transparent 50%)}
  .wrap{position:relative;display:flex;height:100%;padding:64px 70px;gap:34px;align-items:center}
  .left{flex:1.15;min-width:0}
  .brand{display:flex;align-items:center;gap:14px;margin-bottom:30px}
  .brand img{width:56px;height:56px;border-radius:14px}
  .brand b{font-size:22px;letter-spacing:.04em}
  .brand span{display:block;font-size:12px;letter-spacing:.18em;color:#b7c9c0;margin-top:2px}
  h1{font-family:Georgia,"Songti SC","SimSun",serif;font-size:54px;line-height:1.25;letter-spacing:.01em;color:#fffaf0}
  h1 em{font-style:normal;color:#e2b264}
  p{margin-top:20px;font-size:21px;line-height:1.7;color:#c8d8d0;max-width:560px}
  .stats{display:flex;gap:36px;margin-top:34px}
  .stats b{display:block;font-family:Georgia,serif;font-size:36px;color:#e2b264;line-height:1}
  .stats span{font-size:14px;color:#a9bfb5}
  .art{flex:.85}
  .art img{width:100%;border-radius:28px;border:6px solid rgba(246,239,225,.14)}
  .foot{position:absolute;left:70px;bottom:28px;font-size:14px;color:#8fa89b;letter-spacing:.06em}
</style></head><body><div class="bg"></div><div class="wrap">
  <div class="left">
    <div class="brand"><img src="${BASE}/assets/images/logo-mark.svg" alt=""><div><b>家庭财富指南</b><span>FAMILY WEALTH GUIDE</span></div></div>
    <h1>把家庭的财务安排，<br><em>讲清楚、算明白</em>、做得到</h1>
    <p>九大栏目 · 54 篇原创长文 · 9 个本地计算工具，陪普通家庭建立长期的财务秩序。</p>
    <div class="stats"><div><b>9</b><span>大栏目</span></div><div><b>54</b><span>篇原创文章</span></div><div><b>9</b><span>个本地工具</span></div></div>
  </div>
  <div class="art"><img src="${BASE}/assets/images/hero-illustration.svg" alt=""></div>
</div><div class="foot">不承诺收益 · 区分地区规则 · 假设透明 · 数据仅保存在本机浏览器</div></body></html>`, { waitUntil: "load" });
await page.waitForTimeout(300);
await page.screenshot({ path: path.join(ASSETS, "og-cover.png"), type: "png" });
console.log("已生成 assets/images/og-cover.png");

/* 2. README 截图 */
async function shot(url, file, { width = 1440, height = 1000, fullPage = false, action } = {}) {
  await page.setViewportSize({ width, height });
  await page.goto(BASE + url, { waitUntil: "load" });
  await page.evaluate(async () => {
    document.querySelectorAll("img").forEach((i) => (i.loading = "eager"));
    await Promise.all(Array.from(document.images).map((i) => (i.complete ? Promise.resolve() : new Promise((r) => { i.onload = r; i.onerror = r; }))));
  });
  if (action) await action(page);
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(SHOTS, file), fullPage });
  console.log("已截图 docs/screenshots/" + file);
}

await shot("/", "home-desktop.png");
await shot("/", "home-mobile.png", { width: 390, height: 844 });
await shot("/sections/", "sections-overview.png");
await shot("/tools/", "tools-overview.png");
await shot("/tools/balance-sheet/", "balance-sheet-tool.png");
await shot("/tools/retirement-planner/", "retirement-tool.png", {
  action: async (p) => {
    await p.fill("#f-retireAge", "63");
    await p.click('#toolForm button[type="submit"]');
    await p.waitForTimeout(150);
  },
});
await shot("/tools/legacy-checklist/", "legacy-checklist-mobile.png", { width: 390, height: 844 });
await shot("/articles/family-balance-sheet-guide/", "article-sample.png");
for (const w of [375, 430, 768, 1024]) {
  await shot("/", `responsive-home-${w}.png`, { width: w, height: w <= 430 ? 844 : 1000 });
}

await browser.close();
server.close();
console.log("截图生成完成。");
