(function () {
  "use strict";

  const NS = "fwg:v1:";
  const tool = document.body.getAttribute("data-tool");
  const form = document.getElementById("toolForm");
  if (!tool || !form) return;

  /* ---------------- 通用工具 ---------------- */
  const nf0 = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat("zh-CN", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const nf2 = new Intl.NumberFormat("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function money(n) {
    if (!Number.isFinite(n)) return "—";
    return (n < 0 ? "-" : "") + "¥" + nf0.format(Math.round(Math.abs(n)));
  }
  function wan(n) {
    if (!Number.isFinite(n)) return "—";
    const abs = Math.abs(n);
    if (abs >= 1e8) return (n / 1e8).toFixed(2) + " 亿元";
    if (abs >= 1e4) return (n < 0 ? "-" : "") + (abs / 1e4).toFixed(1) + " 万元";
    return money(n);
  }
  function pct(n, d = 1) {
    if (!Number.isFinite(n)) return "—";
    return n.toFixed(d) + "%";
  }
  function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
  }
  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }
  function setHTML(id, html) {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  }

  const store = {
    load(key) {
      try {
        const raw = localStorage.getItem(NS + key);
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    },
    save(key, data) {
      try {
        localStorage.setItem(NS + key, JSON.stringify(data));
        return true;
      } catch (e) {
        return false;
      }
    },
    clear(key) {
      try {
        localStorage.removeItem(NS + key);
      } catch (e) {
        /* ignore */
      }
    },
  };

  function readForm() {
    const data = {};
    form.querySelectorAll("input, select").forEach((el) => {
      if (!el.name) return;
      if (el.type === "radio") {
        if (el.checked) data[el.name] = el.value;
        return;
      }
      if (el.type === "checkbox") {
        data[el.name] = el.checked;
        return;
      }
      data[el.name] = String(el.value).trim();
    });
    return data;
  }

  function applyValues(values) {
    if (!values) return;
    form.querySelectorAll("input, select").forEach((el) => {
      if (!el.name) return;
      const v = values[el.name];
      if (v === undefined) return;
      if (el.type === "radio") {
        el.checked = String(v) === el.value;
      } else if (el.type === "checkbox") {
        el.checked = Boolean(v);
      } else {
        el.value = v;
      }
    });
  }

  function clearErrors() {
    form.querySelectorAll(".is-invalid").forEach((el) => el.classList.remove("is-invalid"));
    form.querySelectorAll(".error.is-visible").forEach((el) => {
      el.classList.remove("is-visible");
      el.textContent = "";
    });
    form.querySelectorAll(".field-error").forEach((el) => el.classList.remove("field-error"));
  }

  function setErrors(errors) {
    clearErrors();
    let first = null;
    Object.keys(errors).forEach((name) => {
      const msg = errors[name];
      const input = form.querySelector(`[name="${name}"]`);
      const errEl = form.querySelector(`[data-error-for="${name}"]`);
      if (errEl) {
        errEl.textContent = msg;
        errEl.classList.add("is-visible");
      }
      if (input) {
        input.classList.add("is-invalid");
        input.setAttribute("aria-invalid", "true");
        const field = input.closest(".field, .quiz-item");
        if (field) field.classList.add("field-error");
        if (!first) first = input;
      } else if (name === "_form") {
        setStatus("danger", msg);
      }
    });
    if (first) first.setAttribute("aria-invalid", "true");
  }

  form.querySelectorAll(".is-invalid").forEach((el) => el.removeAttribute("aria-invalid"));

  function setStatus(type, html) {
    const el = document.getElementById("toolStatus");
    if (!el) return;
    el.className = "tool-status is-visible status-" + type;
    el.innerHTML = html;
  }

  let noteTimer = null;
  function flashNote(text, ok) {
    const note = form.querySelector("[data-saved-note]");
    if (!note) return;
    note.textContent = text;
    note.classList.toggle("is-saved", Boolean(ok));
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => {
      note.textContent = "";
      note.classList.remove("is-saved");
    }, 3200);
  }

  function numField(raw, label, opts = {}) {
    const { min = 0, max = 1e13, integer = false } = opts;
    if (raw === "" || raw === undefined || raw === null) return { error: `请填写${label}` };
    const n = Number(String(raw).replace(/[,，\s]/g, ""));
    if (!Number.isFinite(n)) return { error: `${label}必须是有效数字` };
    if (n < min) return { error: `${label}不能小于 ${nf0.format(min)}` };
    if (n > max) return { error: `${label}不能超过 ${nf0.format(max)}` };
    if (integer && !Number.isInteger(n)) return { error: `${label}需为整数` };
    return { value: n };
  }

  function renderBreakdown(id, rows) {
    const el = document.getElementById(id);
    if (!el) return;
    const max = Math.max(...rows.map((r) => r.bar ?? r.value), 1);
    el.innerHTML = rows
      .map((r) => {
        const w = r.pct !== undefined ? clamp(r.pct, 0, 100) : clamp(((r.bar ?? r.value) / max) * 100, 0, 100);
        return `<div class="breakdown-row"><div class="breakdown-top"><span>${esc(r.label)}</span><strong>${esc(r.display)}</strong></div><div class="bar ${r.cls || ""}"><i style="width:${w.toFixed(1)}%"></i></div></div>`;
      })
      .join("");
  }

  function bindTool(slug, { validate, render, afterClear }) {
    let cleared = false;
    const attempt = ({ silent = false, save = false } = {}) => {
      const raw = readForm();
      const { values, errors } = validate(raw);
      const errorKeys = Object.keys(errors);
      if (errorKeys.length) {
        if (!silent) setErrors(errors);
        if (save) flashNote("请先修正输入错误", false);
        return false;
      }
      if (!silent) clearErrors();
      render(values);
      if (save && !cleared) {
        const ok = store.save(slug, { values: raw, updatedAt: Date.now() });
        flashNote(ok ? "已保存到本机浏览器" : "本地存储不可用，结果不会保留", ok);
      }
      return true;
    };

    const saved = store.load(slug);
    if (saved && saved.values) applyValues(saved.values);

    form.addEventListener("input", () => attempt({ silent: true }));
    form.addEventListener("change", () => attempt({ silent: true }));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      attempt({ save: true });
    });
    form.querySelectorAll("[data-clear]").forEach((btn) => {
      btn.addEventListener("click", () => {
        store.clear(slug);
        form.reset();
        clearErrors();
        flashNote("已清空本机保存的数据并恢复默认值", true);
        if (afterClear) afterClear();
        attempt({ silent: true });
      });
    });

    if (saved && saved.values) {
      flashNote("已载入本机保存的数据", true);
    }
    attempt({ silent: true });
  }

  /* ================================================================
     1. 家庭资产负债表
     ================================================================ */
  if (tool === "balance-sheet") {
    const assetFields = [
      ["cash", "现金与活期存款"],
      ["deposits", "定期存款与货币基金"],
      ["investments", "基金、股票、理财等投资"],
      ["realEstate", "自住房产市值"],
      ["vehicle", "车辆估值"],
      ["otherAssets", "其他资产"],
    ];
    const liabFields = [
      ["mortgage", "房贷余额"],
      ["consumerDebt", "消费贷与车贷余额"],
      ["creditCards", "信用卡未还金额"],
      ["otherDebt", "其他负债"],
    ];

    bindTool("balance-sheet", {
      validate(raw) {
        const values = {};
        const errors = {};
        const check = (name, label, opts) => {
          const r = numField(raw[name], label, opts || { max: 1e13 });
          if (r.error) errors[name] = r.error;
          else values[name] = r.value;
        };
        assetFields.forEach(([name, label]) => check(name, label));
        liabFields.forEach(([name, label]) => check(name, label));
        const exp = numField(raw.monthlyExpense === "" ? "0" : raw.monthlyExpense, "每月必要支出", { max: 1e9 });
        if (exp.error) errors.monthlyExpense = exp.error;
        else values.monthlyExpense = exp.value;
        return { values, errors };
      },
      render(v) {
        const assets = v.cash + v.deposits + v.investments + v.realEstate + v.vehicle + v.otherAssets;
        const liabilities = v.mortgage + v.consumerDebt + v.creditCards + v.otherDebt;
        const net = assets - liabilities;
        const liquid = v.cash + v.deposits + v.investments;
        const debtRatio = assets > 0 ? (liabilities / assets) * 100 : liabilities > 0 ? 100 : 0;
        const liqMonths = v.monthlyExpense > 0 ? liquid / v.monthlyExpense : null;

        setText("bs-networth", wan(net));
        setText("bs-assets", wan(assets));
        setText("bs-liabilities", wan(liabilities));
        setText("bs-debt-ratio", assets > 0 || liabilities > 0 ? pct(debtRatio) : "—");
        setText("bs-liquid", wan(liquid));
        setText("bs-liq-months", liqMonths === null ? "—（未填月支出）" : nf1.format(liqMonths) + " 个月");
        setText("bs-debt-hint", "负债 ÷ 资产");

        const assetRows = assetFields
          .filter(([n]) => v[n] > 0)
          .map(([n, label]) => ({ label, value: v[n], display: wan(v[n]) }));
        if (assetRows.length) renderBreakdown("bs-asset-breakdown", assetRows);
        else setHTML("bs-asset-breakdown", '<p class="muted" style="font-size:13.5px">暂无资产数据</p>');

        const liabRows = liabFields
          .filter(([n]) => v[n] > 0)
          .map(([n, label]) => ({ label, value: v[n], display: wan(v[n]), cls: "red" }));
        if (liabRows.length) renderBreakdown("bs-liab-breakdown", liabRows);
        else setHTML("bs-liab-breakdown", '<p class="muted" style="font-size:13.5px">暂无负债，保持良好</p>');

        const notes = [];
        let level = "good";
        if (net < 0) {
          level = "danger";
          notes.push("净资产为负，说明负债已超过全部资产，应优先制定还债计划并暂停新增高息负债。");
        }
        if (debtRatio >= 60 && assets > 0) {
          level = "danger";
          notes.push(`资产负债率约 ${pct(debtRatio)}，高于 60%，家庭对资产价格下跌和收入中断较为敏感。`);
        } else if (debtRatio >= 40 && assets > 0) {
          if (level !== "danger") level = "warn";
          notes.push(`资产负债率约 ${pct(debtRatio)}，处于 40%–60% 的偏高水平，建议控制新增负债。`);
        } else if (assets > 0 && level === "good") {
          notes.push(`资产负债率约 ${pct(debtRatio)}，处于相对稳健区间（一般参考值低于 40%）。`);
        }
        if (liqMonths !== null) {
          if (liqMonths < 3 && liquid > 0) {
            if (level === "good") level = "warn";
            notes.push(`可变现资产约可覆盖 ${nf1.format(liqMonths)} 个月必要支出，低于常用的 3–6 个月参考，建议补充应急储备。`);
          } else if (liqMonths >= 6) {
            notes.push(`可变现资产可覆盖约 ${nf1.format(liqMonths)} 个月必要支出，短期缓冲较充足。`);
          } else {
            notes.push(`可变现资产约可覆盖 ${nf1.format(liqMonths)} 个月必要支出，接近 3–6 个月参考区间。`);
          }
        } else {
          notes.push("填写“每月必要支出”后可进一步估算流动性可支撑月数。");
        }
        setStatus(level, notes.join("<br>"));
      },
    });
  }

  /* ================================================================
     2. 家庭现金流计算器
     ================================================================ */
  if (tool === "cash-flow") {
    const incomeFields = [
      ["salary", "工资与奖金（税后）"],
      ["sideIncome", "副业与劳务收入"],
      ["investmentIncome", "利息、股息与租金"],
      ["otherIncome", "其他收入"],
    ];
    const expenseFields = [
      ["housing", "房租房贷与物业"],
      ["living", "餐饮与日用"],
      ["transport", "交通与通讯"],
      ["educationHealth", "教育与医疗"],
      ["insurance", "保险保费"],
      ["debtService", "其他还贷与信用卡"],
      ["leisure", "娱乐、旅行与其他"],
    ];

    bindTool("cash-flow", {
      validate(raw) {
        const values = {};
        const errors = {};
        const check = (name, label) => {
          const r = numField(raw[name], label, { max: 1e10 });
          if (r.error) errors[name] = r.error;
          else values[name] = r.value;
        };
        incomeFields.forEach(([n, l]) => check(n, l));
        expenseFields.forEach(([n, l]) => check(n, l));
        return { values, errors };
      },
      render(v) {
        const income = incomeFields.reduce((s, [n]) => s + v[n], 0);
        const expense = expenseFields.reduce((s, [n]) => s + v[n], 0);
        const net = income - expense;
        const rate = income > 0 ? (net / income) * 100 : null;

        setText("cf-net", money(net));
        setText("cf-income", money(income));
        setText("cf-expense", money(expense));
        setText("cf-rate", rate === null ? "—" : pct(rate));
        setText("cf-annual", money(net * 12));

        const rows = expenseFields
          .filter(([n]) => v[n] > 0)
          .map(([n, label]) => ({
            label,
            value: v[n],
            display: money(v[n]) + " · " + (expense > 0 ? pct((v[n] / expense) * 100, 0) : "0%"),
            cls: ["housing", "debtService", "insurance"].includes(n) ? "" : "gold",
          }));
        if (rows.length) renderBreakdown("cf-breakdown", rows);
        else setHTML("cf-breakdown", '<p class="muted" style="font-size:13.5px">暂无支出数据</p>');

        if (income <= 0) {
          setStatus("warn", "请填写至少一项收入，才能计算结余与储蓄率。");
          return;
        }
        if (net < 0) {
          setStatus("danger", `每月支出比收入多 ${money(Math.abs(net))}，年度缺口约 ${money(Math.abs(net) * 12)}。建议先检查刚性支出与负债，并动用应急储备前优先调整预算。`);
        } else if (rate >= 30) {
          setStatus("good", `每月结余 ${money(net)}，储蓄率 ${pct(rate)}，处于较高水平。请确认结余已按目标分配，而不是停留在活期账户。`);
        } else if (rate >= 10) {
          setStatus("info", `每月结余 ${money(net)}，储蓄率 ${pct(rate)}。可结合预算规划器，逐步把储蓄率提高到 20% 左右。`);
        } else {
          setStatus("warn", `每月结余 ${money(net)}，储蓄率仅 ${pct(rate)}，低于常用的 10%–20% 参考区间，建议优先压缩弹性支出。`);
        }
      },
    });
  }

  /* ================================================================
     3. 家庭预算规划器
     ================================================================ */
  if (tool === "budget-planner") {
    bindTool("budget-planner", {
      validate(raw) {
        const values = {};
        const errors = {};
        const check = (name, label, opts) => {
          const r = numField(raw[name], label, opts);
          if (r.error) errors[name] = r.error;
          else values[name] = r.value;
        };
        check("income", "税后月收入", { min: 1, max: 1e9 });
        check("essential", "必要支出", { max: 1e9 });
        check("flexible", "弹性支出", { max: 1e9 });
        check("savings", "储蓄与投资", { max: 1e9 });
        return { values, errors };
      },
      render(v) {
        const rec = { essential: v.income * 0.5, flexible: v.income * 0.3, savings: v.income * 0.2 };
        const sum = v.essential + v.flexible + v.savings;
        const unallocated = v.income - sum;
        const actualRate = (v.savings / v.income) * 100;

        setText("bp-rate", pct(actualRate));
        setText("bp-rec-essential", money(rec.essential));
        setText("bp-rec-flexible", money(rec.flexible));
        setText("bp-rec-savings", money(rec.savings));
        setText("bp-actual-essential", money(v.essential) + " · " + pct((v.essential / v.income) * 100, 0));
        setText("bp-actual-flexible", money(v.flexible) + " · " + pct((v.flexible / v.income) * 100, 0));
        setText("bp-actual-savings", money(v.savings) + " · " + pct(actualRate, 0));
        setText("bp-unallocated", unallocated === 0 ? "已全部分配" : unallocated > 0 ? "未分配 " + money(unallocated) : "超支 " + money(Math.abs(unallocated)));

        const diffText = (actual, target, lowerIsBetter) => {
          const d = actual - target;
          if (Math.abs(d) < 1) return "与建议基本一致";
          const abs = money(Math.abs(d));
          if (lowerIsBetter) return d > 0 ? "高于建议 " + abs : "低于建议 " + abs;
          return d > 0 ? "高于建议 " + abs : "低于建议 " + abs;
        };
        setText("bp-diff-essential", diffText(v.essential, rec.essential, true));
        setText("bp-diff-flexible", diffText(v.flexible, rec.flexible, true));
        setText("bp-diff-savings", diffText(v.savings, rec.savings, false));

        renderBreakdown("bp-breakdown", [
          { label: "必要支出（实际占比）", value: v.essential, display: pct((v.essential / v.income) * 100) + " · 参考 50%", cls: "blue" },
          { label: "弹性支出（实际占比）", value: v.flexible, display: pct((v.flexible / v.income) * 100) + " · 参考 30%", cls: "gold" },
          { label: "储蓄与投资（实际占比）", value: v.savings, display: pct(actualRate) + " · 参考 20%", cls: "" },
        ]);

        if (unallocated < -1) {
          setStatus("danger", `三类合计超出月收入 ${money(Math.abs(unallocated))}，预算不可持续。请优先压缩弹性支出或重新核对收入数据。`);
        } else if (actualRate >= 20 && unallocated >= 0) {
          setStatus("good", `预算覆盖全部收入，储蓄率 ${pct(actualRate)}，达到 50/30/20 参考中的储蓄目标。` + (unallocated > 1 ? ` 仍有 ${money(unallocated)} 未分配，可补充到储蓄或应急金。` : ""));
        } else if (unallocated > 1) {
          setStatus("info", `还有 ${money(unallocated)} 未分配。建议先把未分配部分转入储蓄或应急储备，再考虑提高弹性支出。`);
        } else {
          setStatus("warn", `储蓄率 ${pct(actualRate)} 低于 20% 参考值。50/30/20 只是通用起点，请结合家庭阶段、负债与刚性支出调整，而不是机械套用。`);
        }
      },
    });
  }

  /* ================================================================
     4. 应急储备金计算器
     ================================================================ */
  if (tool === "emergency-fund") {
    bindTool("emergency-fund", {
      validate(raw) {
        const values = {};
        const errors = {};
        const add = (name, label, opts) => {
          const r = numField(raw[name], label, opts);
          if (r.error) errors[name] = r.error;
          else values[name] = r.value;
        };
        add("monthlyEssential", "每月必要支出", { min: 1, max: 1e9 });
        add("targetMonths", "目标保障月数", { min: 1, max: 24, integer: true });
        add("currentSavings", "现有应急储备", { max: 1e10 });
        add("monthlySaving", "每月可存入金额", { max: 1e8 });
        return { values, errors };
      },
      render(v) {
        const target = v.monthlyEssential * v.targetMonths;
        const gap = Math.max(0, target - v.currentSavings);
        const progress = target > 0 ? clamp((v.currentSavings / target) * 100, 0, 100) : 0;
        const covered = v.currentSavings / v.monthlyEssential;
        const monthsToGoal = gap <= 0 ? 0 : v.monthlySaving > 0 ? Math.ceil(gap / v.monthlySaving) : null;

        setText("ef-gap", money(gap));
        setText("ef-target", money(target));
        setText("ef-covered", `${nf1.format(covered)} 个月`);
        setText("ef-progress", pct(progress, 1));
        setText("ef-months", monthsToGoal === null ? "—" : monthsToGoal === 0 ? "已达标" : monthsToGoal + " 个月");
        const bar = document.getElementById("ef-bar");
        if (bar) bar.style.width = progress.toFixed(1) + "%";

        if (gap <= 0) {
          setStatus("good", `应急储备已覆盖 ${nf1.format(covered)} 个月必要支出，达到 ${v.targetMonths} 个月目标（${money(target)}）。建议仍按年复核额度，收入或家庭责任变化时及时调整。`);
        } else if (monthsToGoal === null) {
          setStatus("warn", `距离目标还差 ${money(gap)}。当前每月可存入金额为 0，无法估算达标时间；可先从小额月度自动转入开始。`);
        } else {
          const d = new Date();
          d.setMonth(d.getMonth() + monthsToGoal);
          const y = d.getFullYear();
          const m = d.getMonth() + 1;
          const years = Math.floor(monthsToGoal / 12);
          const months = monthsToGoal % 12;
          const dur = (years > 0 ? years + " 年 " : "") + (months > 0 ? months + " 个月" : years > 0 ? "" : "不足 1 个月");
          setStatus("info", `距离目标还差 ${money(gap)}。若每月存入 ${money(v.monthlySaving)}，约需 ${dur}（按 2026 年 12 月起算，约 ${y} 年 ${m} 月）达标。应急金应放在流动性高、波动小的账户中。`);
        }
      },
    });
  }

  /* ================================================================
     5. 子女教育费用规划器
     ================================================================ */
  if (tool === "education-planner") {
    bindTool("education-planner", {
      validate(raw) {
        const values = {};
        const errors = {};
        const add = (name, label, opts) => {
          const r = numField(raw[name], label, opts);
          if (r.error) errors[name] = r.error;
          else values[name] = r.value;
        };
        add("childAge", "孩子当前年龄", { min: 0, max: 17, integer: true });
        add("yearsToCollege", "距上大学年数", { min: 1, max: 18, integer: true });
        add("studyYears", "大学阶段年数", { min: 1, max: 6, integer: true });
        add("currentCost", "当前每年教育费用", { max: 1e8 });
        add("inflation", "教育费用年通胀率", { min: 0, max: 15 });
        add("annualReturn", "预期年化收益率", { min: 0, max: 15 });
        add("currentSaved", "已储备教育金", { max: 1e10 });
        return { values, errors };
      },
      render(v) {
        const infl = v.inflation / 100;
        const r = v.annualReturn / 100;
        const n = v.yearsToCollege;
        const k = v.studyYears;
        const futureFirst = v.currentCost * Math.pow(1 + infl, n);
        const ratio = (1 + infl) / (1 + r);
        const neededAtStart = Math.abs(ratio - 1) < 1e-9 ? futureFirst * k : futureFirst * ((1 - Math.pow(ratio, k)) / (1 - ratio));
        let totalNominal = 0;
        for (let j = 0; j < k; j += 1) totalNominal += futureFirst * Math.pow(1 + infl, j);
        const savedFV = v.currentSaved * Math.pow(1 + r, n);
        const gap = Math.max(0, neededAtStart - savedFV);
        const months = n * 12;
        const mr = Math.pow(1 + r, 1 / 12) - 1;
        const monthly = gap <= 0 ? 0 : mr > 0 ? (gap * mr) / (Math.pow(1 + mr, months) - 1) : gap / months;

        setText("ep-monthly", money(monthly));
        setText("ep-first-year", wan(futureFirst));
        setText("ep-total-nominal", wan(totalNominal));
        setText("ep-needed", wan(neededAtStart));
        setText("ep-saved-fv", wan(savedFV));
        setText("ep-gap", wan(gap));
        setText("ep-period", `${months} 个月（约 ${n} 年）`);

        if (v.currentCost <= 0) {
          setStatus("info", "当前每年教育费用为 0，按公立义务教育阶段估算时，请额外计入课外班、生活费与大学住宿等实际支出。");
        } else if (gap <= 0) {
          setStatus("good", `按假设条件，现有教育储备在 ${n} 年后的预计价值（${wan(savedFV)}）已覆盖大学阶段所需资金（${wan(neededAtStart)}），无需额外月度储蓄。建议每年复核一次假设。`);
        } else {
          setStatus("info", `要在 ${n} 年后备足 ${wan(neededAtStart)}（按当前收益率折现的高等教育费用），在高估收益、忽略波动的恒定收益假设下，每月需存约 ${money(monthly)}，连续 ${months} 个月。请结合应急金与养老储蓄评估可承受性。`);
        }
      },
    });
  }

  /* ================================================================
     6. 长期储蓄与复利计算器
     ================================================================ */
  if (tool === "compound-interest") {
    bindTool("compound-interest", {
      validate(raw) {
        const values = {};
        const errors = {};
        const add = (name, label, opts) => {
          const r = numField(raw[name], label, opts);
          if (r.error) errors[name] = r.error;
          else values[name] = r.value;
        };
        add("principal", "初始本金", { max: 1e10 });
        add("monthly", "每月追加储蓄", { max: 1e8 });
        add("annualReturn", "预期年化收益率", { min: 0, max: 20 });
        add("years", "储蓄年限", { min: 1, max: 50, integer: true });
        add("inflation", "年通胀率", { min: 0, max: 10 });
        return { values, errors };
      },
      render(v) {
        const r = v.annualReturn / 100 / 12;
        const n = v.years * 12;
        const fvPrincipal = v.principal * Math.pow(1 + r, n);
        const fvContrib = r > 0 ? v.monthly * ((Math.pow(1 + r, n) - 1) / r) : v.monthly * n;
        const fv = fvPrincipal + fvContrib;
        const contributed = v.principal + v.monthly * n;
        const growth = fv - contributed;
        const real = fv / Math.pow(1 + v.inflation / 100, v.years);
        const multiple = contributed > 0 ? fv / contributed : 0;

        setText("ci-fv", wan(fv));
        setText("ci-contrib", wan(contributed));
        setText("ci-growth", wan(growth));
        setText("ci-real", wan(real));
        setText("ci-principal", wan(v.principal));
        setText("ci-monthly-total", wan(v.monthly * n));
        setText("ci-multiple", multiple > 0 ? nf2.format(multiple) + " 倍" : "—");
        setText("ci-real-note", `按年通胀 ${v.inflation}% 折算为今日购买力`);

        const max = Math.max(fv, 1);
        renderBreakdown("ci-breakdown", [
          { label: "初始本金", value: v.principal, display: wan(v.principal), pct: (v.principal / max) * 100 },
          { label: "累计追加投入", value: v.monthly * n, display: wan(v.monthly * n), pct: ((v.monthly * n) / max) * 100, cls: "gold" },
          { label: "假设收益", value: Math.max(0, growth), display: wan(growth), pct: (Math.max(0, growth) / max) * 100, cls: "blue" },
        ]);

        setStatus(
          "info",
          `按每年 ${v.annualReturn}% 的恒定名义收益率、按月复利测算，${v.years} 年后约为 ${wan(fv)}，其中累计投入 ${wan(contributed)}、收益 ${wan(growth)}；折算为今日购买力约 ${wan(real)}。<strong>这是数学推演，不是收益承诺</strong>：实际收益会波动，费用、税费与通胀都会影响结果，历史收益不代表未来表现。`
        );
      },
    });
  }

  /* ================================================================
     7. 退休规划计算器
     ================================================================ */
  if (tool === "retirement-planner") {
    bindTool("retirement-planner", {
      validate(raw) {
        const values = {};
        const errors = {};
        const add = (name, label, opts) => {
          const r = numField(raw[name], label, opts);
          if (r.error) errors[name] = r.error;
          else values[name] = r.value;
        };
        add("currentAge", "当前年龄", { min: 18, max: 70, integer: true });
        add("retireAge", "计划退休年龄", { min: 19, max: 80, integer: true });
        add("lifeExpectancy", "预期寿命", { min: 20, max: 110, integer: true });
        add("currentSavings", "现有退休储备", { max: 1e11 });
        add("monthlySaving", "每月用于退休储蓄", { max: 1e9 });
        add("monthlyExpense", "退休后每月支出（今日购买力）", { min: 1, max: 1e9 });
        add("inflation", "年通胀率", { min: 0, max: 10 });
        add("preReturn", "退休前年化收益率", { min: 0, max: 15 });
        add("postReturn", "退休后年化收益率", { min: 0, max: 15 });
        if (!errors.currentAge && !errors.retireAge && values.retireAge <= values.currentAge) {
          errors.retireAge = "退休年龄必须大于当前年龄";
        }
        if (!errors.retireAge && !errors.lifeExpectancy && values.lifeExpectancy <= values.retireAge) {
          errors.lifeExpectancy = "预期寿命必须大于退休年龄";
        }
        return { values, errors };
      },
      render(v) {
        const yearsToRetire = v.retireAge - v.currentAge;
        const retireYears = v.lifeExpectancy - v.retireAge;
        const rPre = v.preReturn / 100 / 12;
        const n = yearsToRetire * 12;
        const fv = v.currentSavings * Math.pow(1 + rPre, n) + (rPre > 0 ? v.monthlySaving * ((Math.pow(1 + rPre, n) - 1) / rPre) : v.monthlySaving * n);
        const firstYearExpense = v.monthlyExpense * 12 * Math.pow(1 + v.inflation / 100, yearsToRetire);
        const realPost = (1 + v.postReturn / 100) / (1 + v.inflation / 100) - 1;
        const need = Math.abs(realPost) < 1e-6 ? firstYearExpense * retireYears : firstYearExpense * ((1 - Math.pow(1 + realPost, -retireYears)) / realPost);
        const gap = need - fv;
        const factor = rPre > 0 ? (Math.pow(1 + rPre, n) - 1) / rPre : n;
        const additional = gap > 0 ? gap / factor : 0;
        const totalMonthly = v.monthlySaving + additional;

        setText("rp-gap", gap > 0 ? wan(gap) : "无缺口");
        setText("rp-gap-note", gap > 0 ? "退休时名义资金缺口" : `预计结余 ${wan(Math.abs(gap))}`);
        setText("rp-fv", wan(fv));
        setText("rp-need", wan(need));
        setText("rp-retire-years", `${retireYears} 年`);
        setText("rp-monthly", money(v.monthlySaving));
        setText("rp-first-year", wan(firstYearExpense));
        setText("rp-additional", gap > 0 ? money(additional) : "¥0");
        setText("rp-total-monthly", gap > 0 ? money(totalMonthly) : money(v.monthlySaving));

        if (gap <= 0) {
          setStatus("good", `按当前假设，退休时预计可积累 ${wan(fv)}，高于估算所需 ${wan(need)}，结余约 ${wan(Math.abs(gap))}。请仍为长寿、医疗支出上升与收益不及预期预留缓冲。`);
        } else {
          setStatus("warn", `按当前计划，退休时预计缺口约 ${wan(gap)}。若要在退休前补足，每月约需再增加 ${money(additional)} 储蓄（合计每月 ${money(totalMonthly)}）；也可以考虑延后退休、降低退休支出或调整资产配置。

所有数值基于恒定收益率与通胀假设，不构成收益保证。`);
        }
      },
    });
  }

  /* ================================================================
     8. 家庭财务健康检查
     ================================================================ */
  if (tool === "financial-health") {
    const questions = ["q1", "q2", "q3", "q4", "q5", "q6", "q7", "q8"];
    const advice = {
      q1: "优先补足应急储备金：先以覆盖 3 个月必要支出为第一阶段目标，再逐步提高到 6 个月。",
      q2: "每月还款占收入比例偏高：暂停新增负债，梳理高息债务并考虑与银行协商还款安排。",
      q3: "提高储蓄率：用预算规划器找出可压缩的弹性支出，设置工资到账后的自动转存。",
      q4: "补齐家庭保障：优先为经济支柱配置医疗险、重疾险、定期寿险与意外险，再考虑孩子。",
      q5: "改善资产分散度：避免把家庭财富过度集中在单一房产、单一股票或单一货币资产。",
      q6: "写下目标：为教育、养老等长期目标设定金额、时间与每月储蓄额，并定期复盘。",
      q7: "落实传承文件：先立好符合当地法律的遗嘱并指定保险受益人，再考虑信托等工具。",
      q8: "建立年度复盘：每年固定时间检查资产负债、现金流、保单与传承文件，重大变化后及时更新。",
    };
    const ring = document.getElementById("fh-ring");
    const circumference = 2 * Math.PI * 50;
    if (ring) {
      ring.setAttribute("stroke-dasharray", circumference.toFixed(2));
      ring.setAttribute("stroke-dashoffset", circumference.toFixed(2));
    }

    const saved = store.load("financial-health");
    if (saved && saved.values) applyValues(saved.values);

    const evaluate = ({ silent = false, save = false } = {}) => {
      const raw = readForm();
      const missing = questions.filter((q) => raw[q] === undefined);
      form.querySelectorAll(".quiz-item").forEach((item) => {
        const q = item.getAttribute("data-question");
        item.classList.toggle("field-error", missing.includes(q));
      });
      if (missing.length) {
        if (!silent) {
          setStatus("warn", `请先完成全部 8 个问题，还有 ${missing.length} 题未作答。`);
        }
        if (save) flashNote("还有问题未作答", false);
        return;
      }
      const total = questions.reduce((s, q) => s + Number(raw[q]), 0);
      const score = Math.round((total / 16) * 100);
      let grade = "需要优先改善";
      let level = "danger";
      if (score >= 80) {
        grade = "财务稳健";
        level = "good";
      } else if (score >= 60) {
        grade = "整体良好，存在短板";
        level = "info";
      } else if (score >= 40) {
        grade = "需要重点改进";
        level = "warn";
      }

      setText("fh-score", String(score));
      setText("fh-grade", grade);
      setText("fh-summary", `得分 ${score} / 100 · ${grade}`);
      if (ring) ring.setAttribute("stroke-dashoffset", (circumference * (1 - score / 100)).toFixed(2));
      const goodCount = questions.filter((q) => Number(raw[q]) === 2).length;
      setText("fh-good-count", `${goodCount} / 8 项表现良好`);

      const tips = questions.filter((q) => Number(raw[q]) < 2).map((q) => advice[q]);
      const list = document.getElementById("fh-advice");
      if (list) {
        if (tips.length) {
          list.innerHTML = tips.map((t) => `<li>${esc(t)}</li>`).join("");
        } else {
          list.innerHTML = "<li>8 个维度均表现良好。建议保持年度复盘习惯，并在收入、家庭结构或负债发生重大变化时重新评估。</li>";
        }
      }
      setStatus(level, `综合得分 <strong>${score} 分</strong>：${esc(grade)}。评分仅用于自我检查与优先级排序，不代表专业财务诊断。`);
      if (save) {
        const ok = store.save("financial-health", { values: raw, updatedAt: Date.now() });
        flashNote(ok ? "已保存到本机浏览器" : "本地存储不可用，结果不会保留", ok);
      }
    };

    form.addEventListener("change", () => evaluate({ silent: true }));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      evaluate({ save: true });
    });
    form.querySelectorAll("[data-clear]").forEach((btn) => {
      btn.addEventListener("click", () => {
        store.clear("financial-health");
        form.reset();
        form.querySelectorAll(".field-error").forEach((el) => el.classList.remove("field-error"));
        setText("fh-score", "—");
        setText("fh-grade", "尚未评估");
        setText("fh-summary", "完成 8 个问题后生成评分");
        setText("fh-good-count", "—");
        if (ring) ring.setAttribute("stroke-dashoffset", circumference.toFixed(2));
        setHTML("fh-advice", "<li>完成上方问题后，这里会列出针对性的改进建议。</li>");
        const status = document.getElementById("toolStatus");
        if (status) status.className = "tool-status";
        flashNote("已清空本机保存的数据", true);
      });
    });
    if (saved && saved.values) {
      flashNote("已载入本机保存的数据", true);
      evaluate({ silent: false });
    }
  }

  /* ================================================================
     9. 财富传承清单
     ================================================================ */
  if (tool === "legacy-checklist") {
    const boxes = Array.from(form.querySelectorAll('input[type="checkbox"][name^="ck-"]'));
    const groups = Array.from(new Set(boxes.map((b) => b.getAttribute("data-group"))));

    const update = ({ save = false } = {}) => {
      const done = boxes.filter((b) => b.checked);
      const total = boxes.length;
      const count = done.length;
      const percent = total ? Math.round((count / total) * 100) : 0;
      setText("lc-progress", percent + "%");
      setText("lc-done", `${count} 项`);
      setText("lc-todo", `${total - count} 项`);
      setText("lc-groups", `${groups.length} 组`);
      const bar = document.getElementById("lc-bar");
      if (bar) bar.style.width = percent + "%";
      groups.forEach((g) => {
        const items = boxes.filter((b) => b.getAttribute("data-group") === g);
        const d = items.filter((b) => b.checked).length;
        setText(`lc-count-${g}`, `${d} / ${items.length}`);
      });
      let level = "warn";
      let msg = `已完成 ${count} / ${total} 项（${percent}%）。传承安排是持续过程，不必一次完成，但应优先处理遗嘱、受益人与关键文件存放。`;
      if (percent >= 80) {
        level = "good";
        msg = `已完成 ${count} / ${total} 项（${percent}%），准备较为充分。请在家庭结构、资产或当地法律发生变化时及时复核并更新文件。`;
      } else if (percent >= 40) {
        level = "info";
        msg = `已完成 ${count} / ${total} 项（${percent}%），已有基础但仍有明显缺口。建议先补齐“基础文件”与“沟通”两组。`;
      } else if (percent === 0) {
        level = "info";
        msg = "尚未勾选任何事项。可以先从“立下符合当地法律的遗嘱”和“指定保险受益人”开始，本清单不收集任何姓名、证件或账户信息。";
      }
      setStatus(level, msg);
      if (save) {
        const values = {};
        boxes.forEach((b) => {
          values[b.name] = b.checked;
        });
        const ok = store.save("legacy-checklist", { values, updatedAt: Date.now() });
        flashNote(ok ? "已保存到本机浏览器" : "本地存储不可用，进度不会保留", ok);
      }
    };

    const saved = store.load("legacy-checklist");
    if (saved && saved.values) applyValues(saved.values);
    boxes.forEach((b) =>
      b.addEventListener("change", () => {
        update({ save: true });
      })
    );
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      update({ save: true });
    });
    form.querySelectorAll("[data-clear]").forEach((btn) => {
      btn.addEventListener("click", () => {
        store.clear("legacy-checklist");
        boxes.forEach((b) => {
          b.checked = false;
        });
        flashNote("已清空本机保存的勾选进度", true);
        update();
      });
    });
    if (saved && saved.values) flashNote("已载入本机保存的进度", true);
    update();
  }
})();
