(function () {
  "use strict";

  // 移动端导航
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("siteNav");
  if (toggle && nav) {
    const setOpen = (open) => {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "关闭导航菜单" : "打开导航菜单");
      nav.classList.toggle("is-open", open);
      document.body.classList.toggle("nav-open", open);
    };
    toggle.addEventListener("click", () => {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", (e) => {
      if (e.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setOpen(false);
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 900) setOpen(false);
    });
  }

  // 文章总览筛选
  const filterBtns = Array.from(document.querySelectorAll("[data-filter]"));
  if (filterBtns.length) {
    const groups = Array.from(document.querySelectorAll("[data-group]"));
    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-filter");
        filterBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        groups.forEach((g) => {
          g.hidden = target !== "all" && g.getAttribute("data-group") !== target;
        });
        const count = document.getElementById("filterResultCount");
        if (count) {
          const visible = groups.filter((g) => !g.hidden);
          const n = visible.reduce((sum, g) => sum + Number(g.getAttribute("data-count") || 0), 0);
          count.textContent = target === "all" ? `共 ${n} 篇原创文章` : `该栏目共 ${n} 篇文章`;
        }
      });
    });
  }

  // 文章目录高亮
  const tocLinks = Array.from(document.querySelectorAll(".article-toc a[href^='#']"));
  if (tocLinks.length && "IntersectionObserver" in window) {
    const map = new Map();
    tocLinks.forEach((a) => {
      const el = document.getElementById(a.getAttribute("href").slice(1));
      if (el) map.set(el, a);
    });
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          tocLinks.forEach((a) => a.classList.remove("is-current"));
          const link = map.get(entry.target);
          if (link) link.classList.add("is-current");
        });
      },
      { rootMargin: "-90px 0px -70% 0px", threshold: 0 }
    );
    map.forEach((_, el) => observer.observe(el));
  }
})();
