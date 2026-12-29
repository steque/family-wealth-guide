/**
 * 生成项目全部本地 SVG 插画（原创矢量绘制）
 * 运行：npm run assets
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SECTIONS } from "./config.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "assets", "images");
fs.mkdirSync(OUT, { recursive: true });

const write = (name, svg) => fs.writeFileSync(path.join(OUT, name), svg.replace(/\n\s*/g, "\n").trim() + "\n", "utf8");

const CREAM = "#f6efe1";
const GOLD = "#e2b264";
const GOLDD = "#c9923f";

function svg(w, h, inner, title = "") {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${title}">
${inner}
</svg>`;
}

/* ---------- 基础图形 ---------- */
const person = (x, y, s, color, accent = GOLD) => `
<g transform="translate(${x} ${y}) scale(${s})">
  <circle cx="0" cy="-56" r="22" fill="${color}"/>
  <path d="M-34 20c0-30 14-50 34-50s34 20 34 50Z" fill="${color}"/>
  <path d="M-8-42c6-10 22-10 28 0" stroke="${accent}" stroke-width="5" fill="none" stroke-linecap="round"/>
</g>`;

const child = (x, y, s, color, accent = GOLD) => `
<g transform="translate(${x} ${y}) scale(${s})">
  <circle cx="0" cy="-36" r="15" fill="${color}"/>
  <path d="M-22 16c0-20 10-34 22-34s22 14 22 34Z" fill="${color}"/>
  <path d="M-5-28c4-6 14-6 18 0" stroke="${accent}" stroke-width="4" fill="none" stroke-linecap="round"/>
</g>`;

const house = (x, y, s, color, roof = GOLD, window = CREAM) => `
<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M-62 0 0-56 62 0Z" fill="${roof}"/>
  <rect x="-46" y="0" width="92" height="62" rx="4" fill="${color}"/>
  <rect x="-12" y="24" width="24" height="38" rx="3" fill="${window}" opacity=".92"/>
  <rect x="-34" y="12" width="16" height="16" rx="2" fill="${window}" opacity=".8"/>
  <rect x="18" y="12" width="16" height="16" rx="2" fill="${window}" opacity=".8"/>
</g>`;

const coin = (x, y, r, fill = GOLD, stroke = GOLDD) => `
<g>
  <ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.36}" fill="${fill}"/>
  <ellipse cx="${x}" cy="${y - r * 0.28}" rx="${r}" ry="${r * 0.36}" fill="${GOLD}" stroke="${stroke}" stroke-width="${r * 0.08}"/>
  <path d="M${x - r * 0.26} ${y - r * 0.28}h${r * 0.52}M${x} ${y - r * 0.5}v${r * 0.46}" stroke="${stroke}" stroke-width="${r * 0.11}" stroke-linecap="round"/>
</g>`;

const stack = (x, y, r, n, fill = GOLD, stroke = GOLDD) =>
  Array.from({ length: n }, (_, i) => coin(x, y - i * r * 0.34, r, fill, stroke)).join("");

const leaf = (x, y, s, rot, fill, opacity = 0.9) => `
<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M0 0C26-34 58-38 78-24 68 6 36 22 0 0Z" fill="${fill}" opacity="${opacity}"/>`;

const plant = (x, y, s, stem = "#2f6b54", leafColor = "#8fbf8f") => `
<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M0 0C0-40-6-84 4-128" stroke="${stem}" stroke-width="6" fill="none" stroke-linecap="round"/>
  <path d="M0-42C-28-56-44-84-38-108-12-98 2-72 0-42Z" fill="${leafColor}"/>
  <path d="M2-70C30-86 46-114 40-140 14-128 0-100 2-70Z" fill="${leafColor}" opacity=".85"/>
  <path d="M2-104C-16-118-24-140-18-158-2-146 4-124 2-104Z" fill="${leafColor}" opacity=".7"/>
</g>`;

const shieldShape = (x, y, s, fill, stroke = GOLD, mark = true) => `
<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M0-120 88-88v72C88 36 46 82 0 104-46 82-88 36-88-32v-72Z" fill="${fill}"/>
  ${mark ? `<path d="M-36 6 12 50 56-28" stroke="${stroke}" stroke-width="16" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` : ""}
</g>`;

const bookStack = (x, y, s) => `
<g transform="translate(${x} ${y}) scale(${s})">
  <rect x="-120" y="-18" width="240" height="46" rx="12" fill="${GOLD}"/>
  <rect x="-104" y="-48" width="208" height="40" rx="10" fill="${CREAM}"/>
  <rect x="-112" y="-82" width="224" height="44" rx="10" fill="#e9c98f"/>
  <path d="M-84-60h140M-76-28h120" stroke="#a8763a" stroke-width="5" stroke-linecap="round" opacity=".5"/>
</g>`;

/* ---------- Logo & favicon ---------- */
const logo = svg(
  80,
  80,
  `<rect width="80" height="80" rx="20" fill="#143d31"/>
  <path d="M18 42 40 23l22 19" fill="none" stroke="${GOLD}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M25 40v19h30V40" fill="none" stroke="${CREAM}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M40 59V47M40 49c0-7 5-11 11-11 0 7-4 11-11 11Zm0 3c0-6-4-9-9-9 0 6 3 9 9 9Z" fill="none" stroke="${GOLD}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  "家庭财富指南标志"
);
write("logo-mark.svg", logo);
write("favicon.svg", svg(64, 64, `<rect width="64" height="64" rx="14" fill="#143d31"/><path d="M14 34 32 18l18 16M20 33v16h24V33" fill="none" stroke="${CREAM}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M32 49V39" stroke="${GOLD}" stroke-width="4" stroke-linecap="round"/>`));

/* ---------- Hero illustration ---------- */
const hero = svg(
  680,
  560,
  `<defs>
    <linearGradient id="hb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e7efe6"/><stop offset="1" stop-color="#f6efe1"/></linearGradient>
    <linearGradient id="hg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#2c6a55"/><stop offset="1" stop-color="#6ea887"/></linearGradient>
  </defs>
  <rect x="8" y="8" width="664" height="544" rx="40" fill="url(#hb)"/>
  <circle cx="540" cy="112" r="64" fill="${GOLD}" opacity=".55"/>
  <circle cx="112" cy="118" r="34" fill="#94b9a2" opacity=".5"/>
  <path d="M8 420c110-58 214-62 330-24 120 40 228 32 334-18v134H8Z" fill="#c9dccb"/>
  <path d="M8 468c128-52 244-46 366-8 104 32 196 30 298-6v70H8Z" fill="#9fc0a8" opacity=".85"/>
  <g transform="translate(152 298)">${house(0, 0, 1.55, "#1f5c4d", GOLD, "#fff8ec")}</g>
  ${plant(80, 424, 1.2, "#2f6b54", "#6ea887")}
  ${person(372, 436, 1.35, "#1f5c4d")}
  ${person(478, 438, 1.2, "#3c7a63", "#e2b264")}
  ${child(302, 452, 1.15, "#b8753f")}
  <g transform="translate(498 268)">
    <rect x="-98" y="-128" width="196" height="150" rx="20" fill="#fffaf0" stroke="#d9c9ad" stroke-width="2"/>
    <path d="M-70 0v-34M-34 0v-62M2 0v-46M38 0v-84M74 0v-104" stroke="#2c6a55" stroke-width="14" stroke-linecap="round"/>
    <path d="M-74-46-40-78-4-64 34-98 72-116" stroke="${GOLDD}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="72" cy="-116" r="6" fill="${GOLDD}"/>
  </g>
  <g transform="translate(530 448)">
    <ellipse cx="0" cy="34" rx="76" ry="18" fill="#173e33" opacity=".12"/>
    ${stack(0, 28, 34, 4)}
  </g>
  ${leaf(258, 128, 1.05, 12, "#6ea887", 0.8)}
  ${leaf(590, 190, 0.85, -24, "#94b9a2", 0.8)}
  <g transform="translate(92 176)">
    <rect width="170" height="64" rx="16" fill="#fffaf0" stroke="#d9c9ad" stroke-width="2"/>
    <circle cx="32" cy="32" r="15" fill="#e5efe3"/>
    <path d="m25 32 5 5 9-11" stroke="#2c6a55" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="58" y="20" width="86" height="9" rx="4.5" fill="#1f5c4d" opacity=".8"/>
    <rect x="58" y="37" width="58" height="8" rx="4" fill="#8aa596"/>
  </g>`,
  "家庭财务规划插画：房子、家人、资产增长图表与储蓄硬币"
);
write("hero-illustration.svg", hero);

/* ---------- 9 张栏目封面（1200×675） ---------- */
const COVER_BGS = {
  "money-basics": ["#1f5c4d", "#12392f"],
  budgeting: ["#8a5a2b", "#5c3a19"],
  emergency: ["#2f6b7a", "#1c4350"],
  education: ["#a2553b", "#6d3422"],
  investing: ["#3f6b3a", "#25461f"],
  retirement: ["#4a5d8a", "#2c3a5e"],
  insurance: ["#6b4a7a", "#432c50"],
  legacy: ["#7a5a2f", "#4e3719"],
  cases: ["#356a63", "#1e413c"],
};

const FRAME = (bg1, bg2, motif) => svg(
  1200,
  675,
  `<defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient>
    <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.4" fill="#ffffff" opacity=".13"/></pattern>
  </defs>
  <rect width="1200" height="675" fill="url(#bg)"/>
  <rect width="1200" height="675" fill="url(#dots)"/>
  <circle cx="1040" cy="96" r="210" fill="#ffffff" opacity=".07"/>
  <circle cx="96" cy="616" r="170" fill="#ffffff" opacity=".06"/>
  <ellipse cx="600" cy="548" rx="380" ry="52" fill="#000000" opacity=".14"/>
  <g transform="translate(600 ${motif.offsetY || 322}) scale(${motif.scale || 1})">
    ${motif.body}
  </g>`,
  motif.title
);

const motifs = {
  "money-basics": {
    offsetY: 300,
    scale: 1.25,
    title: "家庭财务基础：房屋、账本与平衡",
    body: `
      ${house(-230, 40, 1.5, CREAM, GOLD, "#1f5c4d")}
      <g transform="translate(10 -40)">
        <rect x="-120" y="-130" width="250" height="220" rx="22" fill="${CREAM}"/>
        <rect x="-88" y="-92" width="120" height="14" rx="7" fill="#1f5c4d" opacity=".85"/>
        <path d="M-88-40h186M-88 0h150M-88 40h170" stroke="#b9a98d" stroke-width="10" stroke-linecap="round"/>
        <circle cx="92" cy="56" r="44" fill="${GOLD}"/>
        <path d="M76 56h32M92 40v32" stroke="#6d4a1e" stroke-width="7" stroke-linecap="round"/>
      </g>
      <g transform="translate(260 60)">
        <path d="M0-150v300M-72-112h144" stroke="${GOLD}" stroke-width="12" stroke-linecap="round"/>
        <path d="M-72-112-116-10a48 48 0 0 0 92 0Z" fill="${GOLD}" opacity=".9"/>
        <path d="M72-112 28-10a48 48 0 0 0 92 0Z" fill="${GOLD}" opacity=".9"/>
      </g>`,
  },
  budgeting: {
    offsetY: 320,
    scale: 1.2,
    title: "预算与消费：储蓄罐与饼图",
    body: `
      <g transform="translate(-190 40)">
        <path d="M-110-60c0-72 46-118 110-118S110-132 110-60Z" fill="${CREAM}" opacity=".95"/>
        <rect x="-128" y="-64" width="256" height="34" rx="17" fill="${GOLD}"/>
        <ellipse cx="0" cy="-20" rx="112" ry="26" fill="#d9c8a9"/>
        <circle cx="-40" cy="60" r="40" fill="${GOLD}"/><circle cx="44" cy="52" r="30" fill="${CREAM}"/>
      </g>
      <g transform="translate(140 -10)">
        <circle r="128" fill="${CREAM}" opacity=".16"/>
        <path d="M0 0V-128A128 128 0 0 1 110 66Z" fill="${GOLD}"/>
        <path d="M0 0 110 66A128 128 0 0 1-96 84Z" fill="#f1d9ac" opacity=".9"/>
        <path d="M0 0-96 84A128 128 0 0 1-128 0Z" fill="${CREAM}" opacity=".75"/>
        <circle r="46" fill="${CREAM}"/>
      </g>
      ${coin(300, 100, 44)}`,
  },
  emergency: {
    offsetY: 320,
    scale: 1.22,
    title: "应急储备：雨伞、盾牌与储备硬币",
    body: `
      <g transform="translate(-120 -40)">
        <path d="M-200-40a200 200 0 0 1 400 0c-34-34-66-34-100 0-34-34-66-34-100 0-34-34-66-34-100 0-34-34-66-34-100 0Z" fill="${GOLD}"/>
        <path d="M0-40v200c0 26 34 34 54 8" stroke="${CREAM}" stroke-width="14" fill="none" stroke-linecap="round"/>
      </g>
      ${shieldShape(170, 20, 1.05, CREAM, GOLD)}
      ${stack(-10, 160, 46, 4, GOLD, GOLDD)}`,
  },
  education: {
    offsetY: 320,
    scale: 1.22,
    title: "子女教育：书本、学士帽与成长的幼苗",
    body: `
      ${bookStack(-130, 80, 1.25)}
      <g transform="translate(190 -70)">
        <path d="M-110-10 0-64l110 54L0 44Z" fill="${CREAM}"/>
        <path d="M-62 22v54c0 22 124 22 124 0V22L0 54Z" fill="#e9c98f"/>
        <path d="M110-10v84" stroke="${GOLD}" stroke-width="10" stroke-linecap="round"/>
        <circle cx="110" cy="80" r="14" fill="${GOLD}"/>
      </g>
      ${plant(-300, 130, 1.05, "#5a2f1c", "#f1c9a8")}
      ${child(-330, 176, 1.3, CREAM)}`,
  },
  investing: {
    offsetY: 330,
    scale: 1.22,
    title: "储蓄与投资：复利增长曲线与植物",
    body: `
      <path d="M-330 120h660v20h-660Z" fill="${CREAM}" opacity=".35"/>
      <path d="M-310 100C-180 100-180-30-60-30S60-150 170-150 290-210 320-246" stroke="${GOLD}" stroke-width="20" fill="none" stroke-linecap="round"/>
      ${[ -200, -60, 80, 220 ].map((x, i) => `<rect x="${x - 38}" y="${40 - i * 58}" width="76" height="${120 + i * 58}" rx="14" fill="${CREAM}" opacity="${0.35 + i * 0.16}"/>`).join("")}
      <circle cx="320" cy="-246" r="22" fill="${GOLD}"/>
      ${plant(-330, 130, 1.0, "#1c3b1a", "#a9d3a0")}
      ${stack(300, 130, 44, 3)}`,
  },
  retirement: {
    offsetY: 330,
    scale: 1.2,
    title: "养老规划：朝阳、长椅与从容的退休生活",
    body: `
      <circle cx="-180" cy="-120" r="112" fill="${GOLD}" opacity=".9"/>
      <path d="M-330 130h660" stroke="${CREAM}" stroke-width="8" opacity=".4" stroke-linecap="round"/>
      <g transform="translate(60 70)">
        <rect x="-140" y="-40" width="280" height="22" rx="11" fill="${CREAM}"/>
        <rect x="-120" y="-18" width="14" height="58" fill="${CREAM}" opacity=".8"/>
        <rect x="106" y="-18" width="14" height="58" fill="${CREAM}" opacity=".8"/>
        <rect x="-140" y="-96" width="280" height="17" rx="8.5" fill="${CREAM}" opacity=".85"/>
        <rect x="-120" y="-80" width="12" height="42" fill="${CREAM}" opacity=".7"/>
        <rect x="108" y="-80" width="12" height="42" fill="${CREAM}" opacity=".7"/>
      </g>
      ${person(-40, 108, 1.3, CREAM, GOLD)}
      ${person(200, 108, 1.25, "#d9d2ee", GOLD)}
      ${plant(310, 130, 0.95, "#26335a", "#aab8dd")}
      ${coin(-270, 110, 40)}`,
  },
  insurance: {
    offsetY: 320,
    scale: 1.22,
    title: "保险与保障：守护家庭的盾牌",
    body: `
      ${shieldShape(0, -10, 1.55, CREAM, "#6b4a7a")}
      <g transform="translate(0 18)">
        ${person(-64, 44, 0.86, "#6b4a7a", GOLD)}
        ${person(66, 44, 0.86, "#8a6a99", GOLD)}
        ${child(2, 62, 0.78, "#a2553b")}
      </g>
      <path d="M-300 30c40-56 80-56 120 0M180 30c40-56 80-56 120 0" stroke="${GOLD}" stroke-width="12" fill="none" stroke-linecap="round"/>
      ${leaf(290, -120, 1.0, -20, "#d9c2e3", 0.8)}
      ${leaf(-290, -110, 0.9, 200, "#d9c2e3", 0.7)}`,
  },
  legacy: {
    offsetY: 310,
    scale: 1.18,
    title: "财富传承：根深叶茂的大树与家庭",
    body: `
      <path d="M0-40C-10 40-40 80-120 130M0-40c14 60 40 96 130 130M0-40v170M0-10c-40 0-70 20-90 60M0 20c40-6 70 10 90 46" stroke="${GOLD}" stroke-width="14" fill="none" stroke-linecap="round" opacity=".8"/>
      <path d="M0 120v50" stroke="#e9d6b6" stroke-width="26" stroke-linecap="round"/>
      <circle cx="-110" cy="-120" r="96" fill="${CREAM}" opacity=".9"/>
      <circle cx="90" cy="-136" r="108" fill="${CREAM}" opacity=".82"/>
      <circle cx="0" cy="-200" r="100" fill="#f1e4cb" opacity=".9"/>
      <circle cx="-190" cy="-72" r="56" fill="${GOLD}" opacity=".9"/>
      ${person(210, 128, 1.1, CREAM, GOLD)}
      ${person(300, 132, 0.95, "#efe3cd", GOLD)}
      ${person(-250, 130, 0.95, "#efe3cd", GOLD)}`,
  },
  cases: {
    offsetY: 320,
    scale: 1.2,
    title: "家庭案例：社区中的普通家庭",
    body: `
      ${house(-230, 20, 1.15, CREAM, GOLD, "#1e413c")}
      ${house(-30, -30, 1.35, "#e9d8ba", GOLD, "#1e413c")}
      ${house(190, 20, 1.15, CREAM, "#d7b27a", "#1e413c")}
      ${person(-120, 150, 1.15, CREAM, GOLD)}
      ${person(-20, 152, 1.05, "#f1e4cb", GOLD)}
      ${child(56, 160, 1.0, "#e2b264")}
      ${person(290, 150, 1.1, CREAM, GOLD)}
      <path d="M-330 166h660" stroke="${GOLD}" stroke-width="8" opacity=".5" stroke-linecap="round" stroke-dasharray="4 26"/>`,
  },
};

for (const s of SECTIONS) {
  const [bg1, bg2] = COVER_BGS[s.slug];
  write(`module-${s.slug}.svg`, FRAME(bg1, bg2, motifs[s.slug]));
}

console.log(`已生成 ${fs.readdirSync(OUT).filter((f) => f.endsWith(".svg")).length} 个 SVG 资源。`);
