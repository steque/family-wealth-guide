import { esc } from "./render.mjs";

/* ---------- 表单组件 ---------- */
function field(name, label, { value = 0, min = 0, max, step = "any", help = "", unit = "元", wide = false } = {}) {
  return `<div class="field${wide ? " field-full" : ""}">
  <label for="f-${name}">${esc(label)}<span class="unit-tag">（${esc(unit)}）</span></label>
  <input type="number" id="f-${name}" name="${name}" value="${value}" min="${min}"${max !== undefined ? ` max="${max}"` : ""} step="${step}" inputmode="decimal" autocomplete="off">
  ${help ? `<span class="help">${esc(help)}</span>` : ""}
  <p class="error" data-error-for="${name}" role="alert"></p>
</div>`;
}

function actions(label = "计算并保存") {
  return `<div class="form-actions">
  <button class="btn btn-primary" type="submit">${esc(label)}</button>
  <button class="btn btn-outline" type="button" data-clear>清空并重置</button>
  <span class="saved-note" data-saved-note role="status" aria-live="polite"></span>
</div>
<p class="form-privacy">隐私说明：所有输入仅在你自己的浏览器中计算，点击保存后写入本机 localStorage，不会上传到任何服务器。本站不要求填写姓名、身份证号、银行账号等敏感信息。</p>`;
}

function resultCard({ label, valueId, unit = "", sub = "", mainId, stats = [] }) {
  return `<section class="result-card" aria-label="计算结果">
  <h2>${esc(label)}</h2>
  <div class="result-main"><span class="value" id="${mainId}">—</span>${unit ? `<span class="unit">${esc(unit)}</span>` : ""}</div>
  ${sub ? `<p class="result-sub" id="${sub.id || "resultSub"}">${sub.html || ""}</p>` : ""}
  <div class="result-stats">
    ${stats.map((s) => `<div class="result-stat"><span>${esc(s.label)}</span><strong id="${s.id}">—</strong></div>`).join("")}
  </div>
</section>`;
}

function lightCard(title, inner) {
  return `<section class="result-light">
  <h2>${esc(title)}</h2>
  ${inner}
</section>`;
}

function methodBlock(calc, assumptions, privacy) {
  return `<section class="section section-alt" aria-labelledby="methodTitle">
  <div class="container">
    <div class="section-head">
      <div>
        <span class="eyebrow">方法与边界</span>
        <h2 id="methodTitle">计算说明、假设与隐私</h2>
        <p>先了解公式和前提，再使用结果。所有工具均为教育性估算，不构成投资、税务、法律或保险建议。</p>
      </div>
    </div>
    <div class="tool-method">
      <article class="method-item"><h3>计算方法</h3>${calc}</article>
      <article class="method-item"><h3>重要假设与局限</h3>${assumptions}</article>
      <article class="method-item"><h3>输入校验与边界条件</h3>${privacy.validation}</article>
      <article class="method-item"><h3>隐私与本地存储</h3>${privacy.storage}</article>
    </div>
  </div>
</section>`;
}

const STORAGE_NOTE = `<p>数据保存在浏览器 localStorage（键名以 <code>fwg:v1:</code> 开头），不会发送到网络。点击“清空并重置”会删除对应键并恢复默认值。浏览器禁用本地存储或处于隐私模式时，工具仍可正常计算，但不会保留记录。</p>`;

/* ---------- 各工具视图 ---------- */
export const TOOL_VIEWS = {
  "balance-sheet": {
    form: `<div class="form-divider">资产（按当前市值估算）</div>
      <div class="form-grid">
        ${field("cash", "现金与活期存款", { value: 30000 })}
        ${field("deposits", "定期存款与货币基金", { value: 80000 })}
        ${field("investments", "基金、股票、理财等投资", { value: 120000 })}
        ${field("realEstate", "自住房产市值", { value: 1800000 })}
        ${field("vehicle", "车辆估值", { value: 120000 })}
        ${field("otherAssets", "其他资产", { value: 0 })}
      </div>
      <div class="form-divider">负债（按剩余未还余额）</div>
      <div class="form-grid">
        ${field("mortgage", "房贷余额", { value: 900000 })}
        ${field("consumerDebt", "消费贷与车贷余额", { value: 50000 })}
        ${field("creditCards", "信用卡未还金额", { value: 0 })}
        ${field("otherDebt", "其他负债", { value: 0 })}
        ${field("monthlyExpense", "每月必要支出", { value: 8000, help: "用于估算流动性可支撑月数，可填 0 跳过", wide: true })}
      </div>`,
    result: resultCard({
      label: "家庭净资产",
      mainId: "bs-networth",
      sub: { html: "总资产减去总负债后的余额" },
      stats: [
        { label: "总资产", id: "bs-assets" },
        { label: "总负债", id: "bs-liabilities" },
        { label: "资产负债率", id: "bs-debt-ratio" },
        { label: "可变现资产", id: "bs-liquid" },
      ],
    }) +
      lightCard(
        "结构分析",
        `<div class="result-rows">
          <div class="result-row"><span>可变现资产可覆盖必要支出</span><strong id="bs-liq-months">—</strong></div>
          <div class="result-row"><span>资产负债率口径</span><strong id="bs-debt-hint">—</strong></div>
        </div>
        <h3 style="font-size:14px;color:var(--green);margin:18px 0 10px">资产构成</h3>
        <div class="breakdown" id="bs-asset-breakdown"></div>
        <h3 style="font-size:14px;color:var(--green);margin:18px 0 10px">负债构成</h3>
        <div class="breakdown" id="bs-liab-breakdown"></div>`
      ) + '<div class="tool-status" id="toolStatus" role="status" aria-live="polite"></div>',
    method: methodBlock(
      `<p>净资产 = 总资产 − 总负债；资产负债率 = 总负债 ÷ 总资产；流动性月数 = （现金 + 存款 + 投资资产）÷ 每月必要支出。</p>
       <span class="formula">净资产 = Σ资产 − Σ负债</span>
       <p>资产按当前市值或可变现价值估算，负债按剩余未还本金估算，不包含未来收入与养老金权益。</p>`,
      `<ul><li>房产、车辆按你填写的估值计入，未扣除交易税费与处置成本；</li><li>投资资产按市值计入流动性口径，但实际变现可能亏损或需要时间；</li><li>未计入公积金、养老金个人账户等长期权益，避免高估短期流动性。</li></ul>`,
      {
        validation: `<p>所有金额字段要求为 0 到 10 万亿元之间的有效数字；留空或负数会提示错误并保留上一次有效结果。总资产为 0 时资产负债率显示为 100%（若存在负债）或“—”。每月必要支出为 0 时流动性月数显示“—”。</p>`,
        storage: STORAGE_NOTE,
      }
    ),
  },

  "cash-flow": {
    form: `<div class="form-divider">每月收入（税后）</div>
      <div class="form-grid">
        ${field("salary", "工资与奖金", { value: 18000 })}
        ${field("sideIncome", "副业与劳务收入", { value: 2000 })}
        ${field("investmentIncome", "利息、股息与租金", { value: 1000 })}
        ${field("otherIncome", "其他收入", { value: 0 })}
      </div>
      <div class="form-divider">每月支出</div>
      <div class="form-grid">
        ${field("housing", "房租房贷与物业", { value: 5500 })}
        ${field("living", "餐饮与日用", { value: 4500 })}
        ${field("transport", "交通与通讯", { value: 1500 })}
        ${field("educationHealth", "教育与医疗", { value: 2000 })}
        ${field("insurance", "保险保费（月均）", { value: 1000 })}
        ${field("debtService", "其他还贷与信用卡", { value: 500 })}
        ${field("leisure", "娱乐、旅行与其他", { value: 1500, wide: true })}
      </div>`,
    result: resultCard({
      label: "每月净现金流",
      mainId: "cf-net",
      sub: { html: "月收入减去月支出；负数表示入不敷出" },
      stats: [
        { label: "每月总收入", id: "cf-income" },
        { label: "每月总支出", id: "cf-expense" },
        { label: "储蓄率", id: "cf-rate" },
        { label: "年度结余（×12）", id: "cf-annual" },
      ],
    }) +
      lightCard("支出构成", '<div class="breakdown" id="cf-breakdown"></div>') +
      '<div class="tool-status" id="toolStatus" role="status" aria-live="polite"></div>',
    method: methodBlock(
      `<p>净现金流 = 月总收入 − 月总支出；储蓄率 = 净现金流 ÷ 月总收入；年度结余 = 月净现金流 × 12。</p>
       <span class="formula">储蓄率 = (月收入 − 月支出) ÷ 月收入 × 100%</span>
       <p>保险费按年缴保费除以 12 后的月均额填写；年度奖金可平摊到每月，或单独作为年度储蓄处理。</p>`,
      `<ul><li>按固定月度口径估算，未反映季节性收入与年度大额支出；</li><li>房贷支出仅计入月供，本金偿还部分会转化为净资产，但现金流口径仍需扣除；</li><li>通胀与收入增长未纳入，建议每年重新填写一次。</li></ul>`,
      {
        validation: `<p>各字段需为 0 至 100 亿元之间的有效数字。月收入合计为 0 时无法计算储蓄率，会提示补充收入并显示“—”。支出大于收入时给出红色预警与年度缺口。负值、非数字或留空会显示字段级错误。</p>`,
        storage: STORAGE_NOTE,
      }
    ),
  },

  "budget-planner": {
    form: `<div class="form-divider">月度预算（税后口径）</div>
      <div class="form-grid">
        ${field("income", "家庭税后月收入", { value: 20000, min: 1 })}
        ${field("essential", "必要支出", { value: 10000, help: "房贷/房租、餐饮、医疗、保险、交通等刚性支出" })}
        ${field("flexible", "弹性支出", { value: 6000, help: "娱乐、旅行、外食、非必需购物等" })}
        ${field("savings", "储蓄与投资", { value: 4000, help: "应急金、教育金、养老、还债本金等" })}
      </div>
      <p class="form-privacy">50/30/20 法则：必要支出 50%、弹性支出 30%、储蓄 20%。它只是通用起点，高房价或单收入家庭常见必要支出超过 50%，应按实际情况调整，而不是机械套用。</p>`,
    result: resultCard({
      label: "实际储蓄率",
      mainId: "bp-rate",
      sub: { html: "储蓄与投资 ÷ 税后月收入，参考目标 20%" },
      stats: [
        { label: "建议必要支出（50%）", id: "bp-rec-essential" },
        { label: "建议弹性支出（30%）", id: "bp-rec-flexible" },
        { label: "建议储蓄（20%）", id: "bp-rec-savings" },
        { label: "未分配 / 超支", id: "bp-unallocated" },
      ],
    }) +
      lightCard(
        "三类支出对照",
        `<div class="result-rows">
          <div class="result-row"><span>必要支出（实际）</span><strong id="bp-actual-essential">—</strong></div>
          <div class="result-row"><span>与建议差额</span><strong id="bp-diff-essential">—</strong></div>
          <div class="result-row"><span>弹性支出（实际）</span><strong id="bp-actual-flexible">—</strong></div>
          <div class="result-row"><span>与建议差额</span><strong id="bp-diff-flexible">—</strong></div>
          <div class="result-row"><span>储蓄与投资（实际）</span><strong id="bp-actual-savings">—</strong></div>
          <div class="result-row"><span>与建议差额</span><strong id="bp-diff-savings">—</strong></div>
        </div>
        <div class="breakdown" id="bp-breakdown" style="margin-top:16px"></div>`
      ) + '<div class="tool-status" id="toolStatus" role="status" aria-live="polite"></div>',
    method: methodBlock(
      `<p>建议金额 = 税后月收入 × 50% / 30% / 20%；实际占比 = 实际金额 ÷ 税后月收入；未分配金额 = 收入 − 三类支出合计。</p>
       <span class="formula">建议储蓄 = 月收入 × 20%</span>
       <p>若三类合计小于收入，提示未分配金额；若大于收入，给出超支预警。储蓄率低于 20% 时提示结合家庭阶段调整。</p>`,
      `<ul><li>50/30/20 是经验法则，并非普适标准，不同城市、家庭阶段与负债水平差异很大；</li><li>“必要支出”与“弹性支出”的边界因人而异，分类应保持年度一致以便比较；</li><li>未考虑税费、社保缴纳口径差异与年度一次性支出。</li></ul>`,
      {
        validation: `<p>税后月收入必须大于 0；三类支出需为非负有效数字。任一字段留空、为负或超上限时显示错误提示，不更新结果。收入为 0 时提示先填写收入。</p>`,
        storage: STORAGE_NOTE,
      }
    ),
  },

  "emergency-fund": {
    form: `<div class="form-divider">应急储备测算</div>
      <div class="form-grid">
        ${field("monthlyEssential", "每月必要支出", { value: 8000, min: 1, help: "房租/房贷、基础餐饮、水电、医疗、保险、交通等；不含娱乐旅行" })}
        ${field("targetMonths", "目标保障月数", { value: 6, min: 1, max: 24, step: 1, unit: "个月", help: "常用 3–6 个月；收入波动大或单收入家庭可设 9–12 个月" })}
        ${field("currentSavings", "现有应急储备", { value: 20000, help: "仅计入高流动性、低波动资金" })}
        ${field("monthlySaving", "每月可存入金额", { value: 3000 })}
      </div>`,
    result: resultCard({
      label: "应急储备缺口",
      mainId: "ef-gap",
      sub: { html: "目标金额减去现有储备；为 0 表示已达标" },
      stats: [
        { label: "目标金额", id: "ef-target" },
        { label: "当前可覆盖", id: "ef-covered" },
        { label: "完成进度", id: "ef-progress" },
        { label: "预计达标时间", id: "ef-months" },
      ],
    }) +
      lightCard(
        "储备进度",
        `<div class="bar" style="height:12px"><i id="ef-bar" style="width:0%"></i></div>
        <p class="muted" style="font-size:13.5px;margin-top:12px">目标 = 每月必要支出 × 目标保障月数；当前可覆盖月数 = 现有储备 ÷ 每月必要支出。达标时间按每月固定存入、不计利息估算。</p>`
      ) + '<div class="tool-status" id="toolStatus" role="status" aria-live="polite"></div>',
    method: methodBlock(
      `<p>目标金额 = 每月必要支出 × 目标保障月数；缺口 = max(0, 目标金额 − 现有储备)；达标月数 = ⌈缺口 ÷ 每月可存入金额⌉（向上取整）。</p>
       <span class="formula">目标 = 月必要支出 × 保障月数</span>
       <p>达标日期按 2026 年 12 月起算；进度 = min(100%, 现有储备 ÷ 目标金额)。</p>`,
      `<ul><li>不计利息与通胀，属于保守估算；</li><li>3–6 个月是常见经验区间，不是统一标准：收入越不稳定、家庭负担越重，所需月数通常越高；</li><li>应急金应以流动性高、波动小的形式持有，不应计入股票或长期封闭产品。</li></ul>`,
      {
        validation: `<p>每月必要支出需大于 0；目标保障月数需为 1–24 的整数；现有储备与每月存入金额为非负数。每月存入金额为 0 且存在缺口时，达标时间显示“—”并提示先从小额自动转入开始。缺口为 0 时显示“已达标”。</p>`,
        storage: STORAGE_NOTE,
      }
    ),
  },

  "education-planner": {
    form: `<div class="form-divider">教育目标与假设</div>
      <div class="form-grid">
        ${field("childAge", "孩子当前年龄", { value: 6, min: 0, max: 17, step: 1, unit: "岁" })}
        ${field("yearsToCollege", "距上大学还有", { value: 12, min: 1, max: 18, step: 1, unit: "年", help: "按孩子年龄估算；如计划更早留学可自行调整" })}
        ${field("studyYears", "大学阶段年数", { value: 4, min: 1, max: 6, step: 1, unit: "年" })}
        ${field("currentCost", "当前每年教育费用", { value: 30000, help: "按今天价格估算，含学费、住宿与生活费" })}
        ${field("inflation", "教育费用年通胀率", { value: 3, min: 0, max: 15, unit: "%", help: "历史教育支出涨幅常高于一般通胀，此处为假设值" })}
        ${field("annualReturn", "预期年化收益率", { value: 4, min: 0, max: 15, unit: "%", help: "仅用于测算，不代表未来实际收益" })}
        ${field("currentSaved", "已储备教育金", { value: 20000, wide: true })}
      </div>`,
    result: resultCard({
      label: "每月需存金额",
      mainId: "ep-monthly",
      sub: { html: "按恒定收益率假设，从本月起每月定存至孩子上大学" },
      stats: [
        { label: "大学首年费用（未来价）", id: "ep-first-year" },
        { label: "大学阶段总费用（名义）", id: "ep-total-nominal" },
        { label: "入学时所需准备", id: "ep-needed" },
        { label: "现有储备届时价值", id: "ep-saved-fv" },
      ],
    }) +
      lightCard(
        "缺口与期限",
        `<div class="result-rows">
          <div class="result-row"><span>资金缺口（入学时点）</span><strong id="ep-gap">—</strong></div>
          <div class="result-row"><span>储蓄期限</span><strong id="ep-period">—</strong></div>
        </div>
        <p class="muted" style="font-size:13px;margin-top:12px">“入学时所需准备”按大学期间逐年费用以预期收益率折现到入学时点计算；缺口为 0 时每月需存金额为 ¥0。</p>`
      ) + '<div class="tool-status" id="toolStatus" role="status" aria-live="polite"></div>',
    method: methodBlock(
      `<p>大学首年费用 = 当前年费用 × (1 + 教育通胀)ⁿ；入学时所需准备 = 大学期间各年费用按收益率折现到入学时点的现值之和；现有储备届时价值 = 已储备金额 × (1 + 收益率)ⁿ；每月需存 = 缺口按等效月收益率计算的年金PMT。</p>
       <span class="formula">所需准备 = 首年费用 × Σ[(1+通胀)/(1+收益)]ᵏ (k=0…学制−1)</span>
       <p>月收益率取 (1 + 年收益率)^(1/12) − 1；缺口 ≤ 0 时每月需存为 0。</p>`,
      `<ul><li>假设通胀率与投资收益率恒定，实际市场会波动，可能出现阶段性亏损；</li><li>未考虑学费一次性上涨、汇率变化（留学）、税费与教育金账户规则；</li><li>收益率越高，测算所需月储蓄越低，但风险也越高，请勿用高收益假设替代稳健规划；</li><li>教育金规划不应牺牲基本应急储备与家庭养老储蓄。</li></ul>`,
      {
        validation: `<p>年龄 0–17 岁、距上大学 1–18 年、学制 1–6 年的整数；费用为 0 至 1 亿元；通胀率与收益率限定在 0%–15%，避免出现不切实际的负值或极端复利。解析年数小于 1 时提示错误。</p>`,
        storage: STORAGE_NOTE,
      }
    ),
  },

  "compound-interest": {
    form: `<div class="form-divider">储蓄与复利假设</div>
      <div class="form-grid">
        ${field("principal", "初始本金", { value: 50000 })}
        ${field("monthly", "每月追加储蓄", { value: 2000 })}
        ${field("annualReturn", "预期年化收益率", { value: 4.5, min: 0, max: 20, unit: "%", help: "仅为数学假设，不承诺收益；历史收益不代表未来" })}
        ${field("years", "储蓄年限", { value: 20, min: 1, max: 50, step: 1, unit: "年" })}
        ${field("inflation", "年通胀率", { value: 2.5, min: 0, max: 10, unit: "%", help: "用于折算扣除通胀后的购买力" })}
      </div>
      <p class="form-privacy">复利计算器展示的是“如果每年收益恒定”的数学结果。真实投资会出现波动、费用与税费，实际终值可能明显低于或高于此结果。</p>`,
    result: resultCard({
      label: "预计终值（名义口径）",
      mainId: "ci-fv",
      sub: { html: "按月复利计算；假设收益率恒定，不代表实际收益" },
      stats: [
        { label: "累计投入", id: "ci-contrib" },
        { label: "假设收益部分", id: "ci-growth" },
        { label: "扣除通胀后购买力", id: "ci-real" },
        { label: "终值 / 投入倍数", id: "ci-multiple" },
      ],
    }) +
      lightCard(
        "资金构成",
        `<div class="breakdown" id="ci-breakdown"></div>
        <div class="result-rows" style="margin-top:16px">
          <div class="result-row"><span>初始本金</span><strong id="ci-principal">—</strong></div>
          <div class="result-row"><span>定投累计投入</span><strong id="ci-monthly-total">—</strong></div>
          <div class="result-row"><span>购买力口径</span><strong id="ci-real-note">—</strong></div>
        </div>`
      ) + '<div class="tool-status" id="toolStatus" role="status" aria-live="polite"></div>',
    method: methodBlock(
      `<p>按月复利：月利率 r = 年化收益率 ÷ 12，期数 n = 年限 × 12。终值 = 本金 × (1+r)ⁿ + 每月追加 × [((1+r)ⁿ − 1) ÷ r]；当 r = 0 时简化为本金 + 每月追加 × n。</p>
       <span class="formula">FV = P(1+r)ⁿ + PMT × ((1+r)ⁿ − 1) / r</span>
       <p>扣除通胀后的购买力 = 终值 ÷ (1 + 通胀率)^年限；累计投入 = 初始本金 + 每月追加 × 12 × 年限。</p>`,
      `<ul><li>假设收益率每年恒定且按月复利，现实中收益会波动，亏损年份会显著改变结果；</li><li>未扣除基金费率、管理费、交易成本与税费；</li><li>年化收益率不是承诺值，任何“保证收益”表述都不可信；</li><li>通胀按年复利折算，与名义收益率口径不同。</li></ul>`,
      {
        validation: `<p>本金与月追加为非负数（上限分别为 100 亿元与 1 亿元）；年化收益率限定 0%–20%；年限为 1–50 的整数；通胀率 0%–10%。收益率填 0 时按单利（无收益）计算，不会出现除零错误。</p>`,
        storage: STORAGE_NOTE,
      }
    ),
  },

  "retirement-planner": {
    form: `<div class="form-divider">家庭与退休时间</div>
      <div class="form-grid form-grid-3">
        ${field("currentAge", "当前年龄", { value: 32, min: 18, max: 70, step: 1, unit: "岁" })}
        ${field("retireAge", "计划退休年龄", { value: 60, min: 19, max: 80, step: 1, unit: "岁" })}
        ${field("lifeExpectancy", "预期寿命", { value: 85, min: 20, max: 110, step: 1, unit: "岁" })}
      </div>
      <div class="form-divider">储蓄与支出（按今日购买力）</div>
      <div class="form-grid">
        ${field("currentSavings", "现有退休储备", { value: 100000, help: "专用于退休的存款、基金、个人养老金等" })}
        ${field("monthlySaving", "每月用于退休储蓄", { value: 3000 })}
        ${field("monthlyExpense", "退休后每月支出", { value: 6000, min: 1, help: "按今天购买力估算，含基本生活、医疗与休闲" })}
        ${field("inflation", "年通胀率", { value: 2.5, min: 0, max: 10, unit: "%" })}
        ${field("preReturn", "退休前年化收益率", { value: 4.5, min: 0, max: 15, unit: "%", help: "假设值，不代表实际收益" })}
        ${field("postReturn", "退休后年化收益率", { value: 3.5, min: 0, max: 15, unit: "%", help: "退休后通常更保守" })}
      </div>`,
    result: resultCard({
      label: "退休时资金缺口",
      mainId: "rp-gap",
      sub: { id: "rp-gap-note", html: "退休时所需资金减去预计可积累资金" },
      stats: [
        { label: "退休时预计积累", id: "rp-fv" },
        { label: "退休时所需资金", id: "rp-need" },
        { label: "退休后生活年数", id: "rp-retire-years" },
        { label: "当前每月储蓄", id: "rp-monthly" },
      ],
    }) +
      lightCard(
        "补足方案",
        `<div class="result-rows">
          <div class="result-row"><span>退休首年支出（名义）</span><strong id="rp-first-year">—</strong></div>
          <div class="result-row"><span>每月需追加储蓄</span><strong id="rp-additional">—</strong></div>
          <div class="result-row"><span>调整后每月储蓄</span><strong id="rp-total-monthly">—</strong></div>
        </div>
        <p class="muted" style="font-size:13px;margin-top:12px">所需资金按退休后“实际收益率”对逐年支出折现计算；缺口为负时显示“无缺口”。</p>`
      ) + '<div class="tool-status" id="toolStatus" role="status" aria-live="polite"></div>',
    method: methodBlock(
      `<p>退休时预计积累 = 现有储备按退休前月收益率复利 + 每月储蓄年金终值；退休首年支出 = 当前月支出 × 12 × (1 + 通胀)^距退休年数；退休后实际收益率 = (1 + 退休后收益) ÷ (1 + 通胀) − 1；所需资金 = 首年支出 × [1 − (1 + 实际收益率)^(−退休年数)] ÷ 实际收益率。</p>
       <span class="formula">所需资金 = 首年支出 × 年金现值系数(实际收益率, 退休年数)</span>
       <p>缺口 = 所需资金 − 预计积累；每月需追加 = 缺口 ÷ 退休前储蓄年金终值系数。</p>`,
      `<ul><li>未单独建模社保养老金、企业年金与个人养老金账户，若已参加，可将预计领取额从“退休后每月支出”中扣除后填写，或把账户余额计入现有储备；</li><li>假设退休前后收益率恒定、通胀恒定，未考虑长寿风险、重大医疗支出与市场波动序列风险；</li><li>退休后按年末支出折现，实际支出节奏、税费与遗产安排会改变结果；</li><li>4% 规则等经验法则源于特定市场与历史区间，不能直接套用于所有地区与时期。</li></ul>`,
      {
        validation: `<p>年龄与寿命为整数且需满足“当前年龄 &lt; 退休年龄 &lt; 预期寿命”；退休后月支出须大于 0；各比率为 0%–15%（通胀 0%–10%）。不满足年龄顺序时会给出字段级错误。无缺口时追加储蓄为 ¥0。</p>`,
        storage: STORAGE_NOTE,
      }
    ),
  },

  "financial-health": {
    form: (() => {
      const qs = [
        ["q1", "应急储备：你的家庭应急储备金能覆盖几个月的必要支出？", ["6 个月及以上", "3–5 个月", "不足 3 个月"]],
        ["q2", "负债压力：每月还款总额（含房贷）占家庭税后月收入的比例？", ["低于 30%", "30%–50%", "高于 50%"]],
        ["q3", "储蓄率：每月结余占家庭税后月收入的比例？", ["20% 及以上", "10%–20%", "低于 10% 或为负"]],
        ["q4", "保障配置：家庭经济支柱是否配齐医疗险、重疾险、定期寿险与意外险？", ["基本配齐", "有一两项", "几乎没有"]],
        ["q5", "资产分散：家庭资产是否分布在现金、债券、股票等不同类别？", ["较为分散", "一般", "高度集中于单一资产"]],
        ["q6", "目标清晰度：是否为教育、养老等长期目标写明金额与时间？", ["有书面计划", "有大致想法", "没有明确目标"]],
        ["q7", "传承文件：是否已立遗嘱或指定保险受益人，并让家人知晓安排？", ["已完成并告知", "考虑过但未落实", "尚未安排"]],
        ["q8", "复盘习惯：是否至少每年检查一次家庭财务与保单？", ["每年复盘", "偶尔检查", "几乎不复盘"]],
      ];
      return qs
        .map(
          ([q, text, opts], idx) => `<div class="quiz-item" data-question="${q}">
          <p>${idx + 1}. ${esc(text)}</p>
          <div class="quiz-options">
            ${opts.map((o, i) => `<label><input type="radio" name="${q}" value="${2 - i}"><span>${esc(o)}（${2 - i} 分）</span></label>`).join("")}
          </div>
        </div>`
        )
        .join("");
    })(),
    result: `<section class="result-card" aria-label="健康评分">
      <h2>家庭财务健康评分</h2>
      <div class="score-ring">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(246,239,225,.18)" stroke-width="10"/>
          <circle id="fh-ring" cx="60" cy="60" r="50" fill="none" stroke="#e2b264" stroke-width="10" stroke-linecap="round" transform="rotate(-90 60 60)"/>
        </svg>
        <div class="score-text">
          <strong id="fh-score">—</strong>
          <span id="fh-grade">尚未评估</span>
        </div>
      </div>
      <p class="result-sub" id="fh-summary">完成左侧 8 个问题后生成 0–100 分评分</p>
      <div class="result-stats">
        <div class="result-stat"><span>表现良好维度（2 分）</span><strong id="fh-good-count">—</strong></div>
        <div class="result-stat"><span>评分口径</span><strong>8 题等权 · 满分 100</strong></div>
      </div>
    </section>
    <section class="result-light" aria-label="改进建议">
      <h2>优先改进建议</h2>
      <ul class="advice-list" id="fh-advice"><li>完成上方问题后，这里会列出针对性的改进建议。</li></ul>
    </section>
    <div class="tool-status" id="toolStatus" role="status" aria-live="polite"></div>`,
    method: methodBlock(
      `<p>共 8 个维度，每题三档计 2 / 1 / 0 分，总分 16 分，折算为百分制：得分 = 总分 ÷ 16 × 100（四舍五入）。</p>
       <span class="formula">百分制得分 = Σ各题得分 ÷ 16 × 100</span>
       <p>评级：80 分及以上为“财务稳健”，60–79 分为“整体良好，存在短板”，40–59 分为“需要重点改进”，40 分以下为“需要优先改善”。</p>`,
      `<ul><li>评分用于自我检查与确定改进优先级，不是专业财务诊断，也不能反映所有家庭差异；</li><li>不同维度权重相同，未按收入、年龄与家庭阶段调整；</li><li>请结合所在地区的法律、税务与社保规则理解保障与传承相关问题。</li></ul>`,
      {
        validation: `<p>必须完成全部 8 题才能生成评分；未作答时点击按钮会提示剩余题数并高亮对应题目。选择变化会自动更新评分，提交时保存答案到本机。清空会重置全部选择并删除本地记录。</p>`,
        storage: STORAGE_NOTE,
      }
    ),
  },

  "legacy-checklist": {
    form: (() => {
      const groups = [
        {
          id: "docs",
          title: "A. 基础文件",
          items: [
            ["will", "已按所在地区法律要求订立遗嘱，并确认形式与见证人要求"],
            ["beneficiary", "已为保险、养老金等指定受益人，并核对姓名与比例"],
            ["inventory", "已整理重要资产与账户清单（不包含密码，仅记录存放位置与联系人）"],
            ["poa", "如适用，已准备授权委托或意定监护等文件"],
            ["storage", "关键文件原件存放在安全位置，并告知可信家人如何取得"],
          ],
        },
        {
          id: "protection",
          title: "B. 保障与流动性",
          items: [
            ["emergency", "家庭备有可覆盖至少 3–6 个月必要支出的应急储备"],
            ["insurance", "经济支柱已配置医疗、重疾、人寿与意外等必要保障"],
            ["review", "家庭结构变化（结婚、生育、离婚、移民等）后已复核保单与受益人"],
            ["care", "已评估长期护理与高龄医疗费用的来源"],
          ],
        },
        {
          id: "assets",
          title: "C. 资产与工具",
          items: [
            ["map", "已梳理房产、股权、金融资产与数字资产，并记录权属"],
            ["rules", "了解所在地区的继承规则、遗产管理费用与可能涉及的税费"],
            ["trust", "如资产或家庭情况复杂，已咨询专业人士评估遗嘱、信托或保险金信托的适用性"],
            ["debt", "已排查债务与对外担保的连带风险"],
            ["digital", "已为数字资产（照片、社交账号、虚拟财产等）安排访问、备份或继承方式"],
            ["minor", "如子女未成年，已安排监护与教育金支持方式"],
          ],
        },
        {
          id: "communication",
          title: "D. 沟通与演练",
          items: [
            ["talk", "与配偶或成年子女沟通过传承意愿与公平考量"],
            ["meeting", "已或计划召开一次家庭财务说明，告知关键文件与联系人位置"],
            ["update", "约定每 2–3 年或在重大变化后更新清单与文件"],
          ],
        },
      ];
      return groups
        .map(
          (g) => `<div class="check-group-title">${esc(g.title)}<span class="pill pill-plain" id="lc-count-${g.id}">0 / ${g.items.length}</span></div>
          <div class="check-list">
            ${g.items.map(([id, text]) => `<label class="check-item"><input type="checkbox" name="ck-${id}" data-group="${g.id}"><span>${esc(text)}</span></label>`).join("")}
          </div>`
        )
        .join("");
    })(),
    result: `<section class="result-card" aria-label="传承准备进度">
      <h2>传承准备完成进度</h2>
      <div class="result-main"><span class="value" id="lc-progress">0%</span><span class="unit">已勾选事项占比</span></div>
      <div class="progress-track"><i id="lc-bar" style="width:0%"></i></div>
      <div class="result-stats">
        <div class="result-stat"><span>已完成</span><strong id="lc-done">0 项</strong></div>
        <div class="result-stat"><span>待完成</span><strong id="lc-todo">0 项</strong></div>
        <div class="result-stat"><span>清单分组</span><strong id="lc-groups">4 组</strong></div>
        <div class="result-stat"><span>保存方式</span><strong>仅本机浏览器</strong></div>
      </div>
    </section>
    <div class="tool-status" id="toolStatus" role="status" aria-live="polite"></div>
    <div class="assumption-box" style="margin-top:0">
      <h2>重要提醒</h2>
      <p>本清单是通用核对工具，不构成法律或税务意见。遗嘱形式、法定继承顺序、特留份、遗产税与信托监管在不同国家与地区差异很大；请以你所在地区的现行法律为准，并咨询当地律师、税务师或信托专业人士。</p>
    </div>`,
    method: methodBlock(
      `<p>完成进度 = 已勾选事项数 ÷ 事项总数 × 100%（四舍五入）。分组进度分别显示各组的完成项数。</p>
       <span class="formula">完成进度 = 已完成项 ÷ 18 项 × 100%</span>
       <p>≥80% 表示准备较为充分；40%–79% 建议优先补齐基础文件与沟通；低于 40% 建议先从遗嘱与受益人指定开始。</p>`,
      `<ul><li>清单不涉及具体金额与地区细则，不能替代针对个人情况的法律文件；</li><li>“遗嘱”“信托”等工具的有效性与税务后果因地区而异，跨境资产需分别评估；</li><li>家庭沟通与文件更新同样重要，建议每 2–3 年或在重大变化后复核。</li></ul>`,
      {
        validation: `<p>勾选与取消会实时更新进度并自动保存；提交按钮“保存进度”可手动确认保存。清空会取消全部勾选并删除本地记录。不收集任何姓名、证件号、账户或密码信息。</p>`,
        storage: STORAGE_NOTE,
      }
    ),
  },
};
