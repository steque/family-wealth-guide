export const SITE = {
  name: "家庭财富指南",
  enName: "Family Wealth Guide",
  url: "https://steque.github.io/family-wealth-guide/",
  description:
    "面向普通家庭的中文财务规划知识平台：九大栏目、54 篇原创长文与 9 个本地计算工具，覆盖预算、应急金、教育金、养老、保险与传承。",
  tagline: "把家庭的财务安排，讲清楚、算明白、做得到",
  updated: "2026-12-30",
  author: "家庭财富指南编辑部",
  disclaimer:
    "本站内容为面向普通家庭的一般性财务教育与信息整理，不构成投资、税务、法律或保险建议，也不承诺任何收益。不同国家与地区的法律、税务和监管规则差异较大，具体决策请咨询当地持牌专业人士。",
};

export const SECTIONS = [
  {
    slug: "money-basics",
    name: "家庭财务基础",
    en: "Money Basics",
    tagline: "先看清家底，再安排未来",
    description:
      "从资产负债表与现金流表出发，弄清家庭净资产、结余与目标之间的关系，建立一套低摩擦、能坚持的记账与复盘系统。",
    cover: "module-money-basics.svg",
    color: "#1f5c4d",
    toolSlugs: ["balance-sheet", "cash-flow"],
  },
  {
    slug: "budgeting",
    name: "预算与消费",
    en: "Budgeting",
    tagline: "让每一笔钱都有去处",
    description:
      "预算不是压缩生活，而是把有限的收入分配到真正重要的地方。理解 50/30/20、零基预算、年度大额支出与家庭共同预算的适用边界。",
    cover: "module-budgeting.svg",
    color: "#8a5a2b",
    toolSlugs: ["budget-planner"],
  },
  {
    slug: "emergency",
    name: "应急储备",
    en: "Emergency Fund",
    tagline: "先守住底线，再谈增长",
    description:
      "应急储备金是家庭财务的第一道防线。学习如何确定额度、选择存放位置、制定动用规则，并在收入波动或高负债时调整策略。",
    cover: "module-emergency.svg",
    color: "#2f6b7a",
    toolSlugs: ["emergency-fund"],
  },
  {
    slug: "education",
    name: "子女教育",
    en: "Education",
    tagline: "用时间换空间的教育金规划",
    description:
      "教育支出周期长、弹性小。从费用估算、时间匹配到分龄财商教育，帮助家庭在不牺牲养老的前提下为孩子做好准备。",
    cover: "module-education.svg",
    color: "#a2553b",
    toolSlugs: ["education-planner"],
  },
  {
    slug: "investing",
    name: "储蓄与投资",
    en: "Saving & Investing",
    tagline: "理解复利、风险与长期配置",
    description:
      "不预测市场，只管理风险与成本。讲清复利的两面、资产配置、指数基金定投、风险承受能力与再平衡的基本原理。",
    cover: "module-investing.svg",
    color: "#3f6b3a",
    toolSlugs: ["compound-interest"],
  },
  {
    slug: "retirement",
    name: "养老规划",
    en: "Retirement",
    tagline: "用支出法估算退休所需",
    description:
      "退休规划的核心是估算持续支出与长寿风险。理解养老三支柱、个人养老金账户、提取策略，以及夫妻退休时间不同步的安排。",
    cover: "module-retirement.svg",
    color: "#4a5d8a",
    toolSlugs: ["retirement-planner"],
  },
  {
    slug: "insurance",
    name: "保险与保障",
    en: "Insurance",
    tagline: "先保经济支柱，再谈其他",
    description:
      "保险用来转移家庭无法承受的大额风险。分清医疗险、重疾险、寿险、意外险的分工，学会确定保额、阅读条款与做保单年检。",
    cover: "module-insurance.svg",
    color: "#6b4a7a",
    toolSlugs: ["financial-health"],
  },
  {
    slug: "legacy",
    name: "财富传承",
    en: "Legacy",
    tagline: "文件、工具与家庭共识",
    description:
      "传承不等于立一份遗嘱。了解法定继承与遗嘱继承、遗嘱形式、家族信托与保险金信托的作用与边界，并重视家庭沟通。",
    cover: "module-legacy.svg",
    color: "#7a5a2f",
    toolSlugs: ["legacy-checklist"],
  },
  {
    slug: "cases",
    name: "家庭案例",
    en: "Family Cases",
    tagline: "普通家庭的真实算式",
    description:
      "六个基于常见家庭结构编写的综合案例（已匿名化与合成处理），展示不同收入、负债与人生阶段下如何把原则落成具体安排。",
    cover: "module-cases.svg",
    color: "#356a63",
    toolSlugs: ["financial-health", "balance-sheet"],
  },
];

export const TOOLS = [
  {
    slug: "balance-sheet",
    name: "家庭资产负债表",
    shortName: "资产负债表",
    icon: "scale",
    tagline: "盘点资产与负债，计算家庭净资产与负债率",
    description:
      "把存款、投资、房产、车辆等资产与房贷、消费贷、信用卡等负债逐项列出，自动计算总资产、总负债、净资产、资产负债率与流动性情况。",
    sections: ["money-basics"],
  },
  {
    slug: "cash-flow",
    name: "家庭现金流计算器",
    shortName: "现金流",
    icon: "flow",
    tagline: "汇总月度收入与支出，算出结余与储蓄率",
    description:
      "按类别录入家庭月度收入与支出，查看每月净现金流、年度结余和储蓄率，并给出是否需要调整支出的提示。",
    sections: ["money-basics"],
  },
  {
    slug: "budget-planner",
    name: "家庭预算规划器",
    shortName: "预算规划",
    icon: "pie",
    tagline: "对照 50/30/20 法则，规划必要、弹性与储蓄",
    description:
      "输入家庭税后月收入与三类支出，对比 50/30/20 参考比例，得到建议金额与差额，形成可执行的月度预算。",
    sections: ["budgeting"],
  },
  {
    slug: "emergency-fund",
    name: "应急储备金计算器",
    shortName: "应急储备金",
    icon: "shield",
    tagline: "按必要支出与保障月数，计算应急金目标与缺口",
    description:
      "根据家庭每月必要支出、期望保障月数、现有储备和每月可存金额，计算应急金目标、缺口、当前可覆盖月数与达标时间。",
    sections: ["emergency"],
  },
  {
    slug: "education-planner",
    name: "子女教育费用规划器",
    shortName: "教育金规划",
    icon: "book",
    tagline: "估算未来教育费用，计算每月需为孩子存多少",
    description:
      "输入当前每年教育费用、距离上大学年数、通胀率与预期收益率，估算大学阶段总费用并计算每月需准备的金额。",
    sections: ["education"],
  },
  {
    slug: "compound-interest",
    name: "长期储蓄与复利计算器",
    shortName: "复利计算",
    icon: "growth",
    tagline: "查看本金、定投与收益在多年后的构成",
    description:
      "输入初始本金、每月追加储蓄、年化收益率与年限，查看终值、累计投入、收益部分以及扣除通胀后的实际购买力。",
    sections: ["investing"],
  },
  {
    slug: "retirement-planner",
    name: "退休规划计算器",
    shortName: "退休规划",
    icon: "sun",
    tagline: "用支出法估算退休资金缺口与所需储蓄",
    description:
      "根据当前年龄、退休年龄、预期寿命、当前支出与储蓄，估算退休时所需资金、预计可积累资金与缺口。",
    sections: ["retirement"],
  },
  {
    slug: "financial-health",
    name: "家庭财务健康检查",
    shortName: "财务健康检查",
    icon: "heart",
    tagline: "8 个维度自评家庭财务稳健度",
    description:
      "通过 8 个维度的问题快速自评家庭财务健康度，得到 0-100 分与分项建议，帮助确定下一步优先事项。",
    sections: ["insurance", "cases"],
  },
  {
    slug: "legacy-checklist",
    name: "财富传承清单",
    shortName: "传承清单",
    icon: "scroll",
    tagline: "梳理传承文件、保障与沟通事项",
    description:
      "按文件、保障、资产与沟通四组清点传承准备事项，记录完成进度。所有勾选仅保存在本机浏览器。",
    sections: ["legacy"],
  },
];

export const HOME = {
  heroStats: [
    { value: "9", label: "大财务栏目" },
    { value: "54", label: "篇原创长文" },
    { value: "9", label: "个本地计算工具" },
  ],
  pathway: [
    {
      step: "01",
      title: "看清现状",
      text: "用资产负债表和现金流表摸清家底，知道钱从哪里来、到哪里去。",
      href: "tools/balance-sheet/",
      linkText: "打开资产负债表",
    },
    {
      step: "02",
      title: "建立缓冲",
      text: "先备好应急储备金、做好基础保障，再考虑长期投资。",
      href: "tools/emergency-fund/",
      linkText: "计算应急储备金",
    },
    {
      step: "03",
      title: "长期规划",
      text: "为教育、养老与传承设定目标，用时间和复利稳步推进。",
      href: "tools/retirement-planner/",
      linkText: "测算退休缺口",
    },
  ],
  featured: [
    "family-balance-sheet-guide",
    "emergency-fund-how-much",
    "education-cost-estimate",
    "compound-interest-two-sides",
    "retirement-spending-method",
    "case-three-person-emergency-fund",
  ],
  principles: [
    {
      title: "不承诺收益，不预测市场",
      text: "我们只解释原理、公式与假设，提醒风险与不确定性，不推荐具体产品，也不使用“保证收益”“稳赚不赔”一类表述。",
    },
    {
      title: "区分地区，尊重差异",
      text: "涉及继承、信托、保险与税务的内容，均标明适用地区与规则背景；跨境或跨地区安排请咨询当地持牌专业人士。",
    },
    {
      title: "假设透明，来源可查",
      text: "每篇文章与工具都会注明关键假设、计算口径与参考资料，帮助读者判断结论在什么条件下成立。",
    },
  ],
};
