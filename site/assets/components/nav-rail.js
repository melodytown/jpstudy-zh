// 方案 C · 双层分组居中滑轨（Dual-Layer Kinetic Rail）
// 桌面端：顶部居中主滑轨 + 弹性展开二级子滑轨 + 磁吸幽灵悬停 + 滚动吸顶微缩
// 移动端：底部居中 5 组悬浮主滑轨 + 上方弹性浮出二级子滑轨 + 左右滑动切换

/**
 * @typedef {object} NavGroup
 * @property {string} id
 * @property {string} label
 * @property {string} defaultRoute
 * @property {string[]} children
 */

/** @type {NavGroup[]} */
const GROUPS = [
  { id: "home",    label: "首页", defaultRoute: "home",      children: [] },
  { id: "learn",   label: "学习", defaultRoute: "units",     children: ["units", "kana", "chat"] },
  { id: "review",  label: "复习", defaultRoute: "review",    children: [] },
  { id: "library", label: "手册", defaultRoute: "grammar",   children: ["grammar", "phrases", "reading", "listening"] },
  { id: "mine",    label: "我的", defaultRoute: "favorites", children: ["favorites", "about"] },
];

/** @type {Record<string, { label: string, href: string }>} */
const ROUTE_META = {
  home:      { label: "首页",   href: "#/" },
  units:     { label: "课程",   href: "#/units" },
  kana:      { label: "五十音", href: "#/kana" },
  chat:      { label: "对话",   href: "#/chat" },
  review:    { label: "复习",   href: "#/review" },
  grammar:   { label: "语法",   href: "#/grammar" },
  phrases:   { label: "短语",   href: "#/phrases" },
  reading:   { label: "阅读",   href: "#/reading" },
  listening: { label: "听力",   href: "#/listening" },
  favorites: { label: "收藏",   href: "#/favorites" },
  about:     { label: "关于",   href: "#/about" },
  search:    { label: "检索",   href: "#/search" },
  settings:  { label: "设置",   href: "#/settings" },
};

const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** @param {string} route */
function groupOf(route) {
  if (!route) return null;
  if (route === "home" || route === "review") return route;
  for (const g of GROUPS) {
    if (g.children.includes(route)) return g.id;
  }
  return null;
}

/**
 * 计算元素在滑轨内的未缩放局部左偏移（免疫父级 transform: scale / translate 影响）
 * @param {HTMLElement} el
 * @param {HTMLElement} rail
 */
function offsetLeftInRail(el, rail) {
  let x = 0;
  /** @type {HTMLElement | null} */
  let cur = el;
  while (cur && cur !== rail) {
    x += cur.offsetLeft;
    cur = /** @type {HTMLElement | null} */ (cur.offsetParent);
  }
  return x;
}

/** @type {WeakMap<HTMLElement, Animation>} */
const runningAnims = new WeakMap();

/**
 * 液态弹性滑块动画（横向拉伸 + 轻微压扁 + 微过冲回弹），连点可无缝接力
 * @param {HTMLElement | null} rail
 * @param {HTMLElement | null} thumb
 * @param {HTMLElement | null} targetEl
 * @param {{ instant?: boolean }} [opts]
 */
function glideThumb(rail, thumb, targetEl, { instant = false } = {}) {
  if (!rail || !thumb) return;
  if (!targetEl) {
    thumb.style.opacity = "0";
    return;
  }
  if (rail.clientWidth === 0 || targetEl.offsetWidth === 0) return;

  const toX = offsetLeftInRail(targetEl, rail);
  const toW = targetEl.offsetWidth;

  const cs = getComputedStyle(thumb);
  const wasHidden = thumb.style.opacity === "0" || !thumb.dataset.ready;
  const fromX = wasHidden ? toX : (parseFloat(cs.left) || toX);
  const fromW = wasHidden ? toW : (parseFloat(cs.width) || toW);

  const prevAnim = runningAnims.get(thumb);
  if (prevAnim) {
    prevAnim.cancel();
    runningAnims.delete(thumb);
  }

  thumb.style.opacity = "1";
  thumb.style.left = `${toX}px`;
  thumb.style.width = `${toW}px`;
  thumb.style.transform = "scaleY(1)";
  thumb.dataset.ready = "1";

  if (instant || wasHidden || reducedMotion() || typeof thumb.animate !== "function") return;

  const dx = toX - fromX;
  const dist = Math.abs(dx);
  if (dist < 1 && Math.abs(toW - fromW) < 1) return;

  const dir = Math.sign(dx);
  const pad = 4;
  const maxRight = rail.clientWidth - pad;
  const stretch = Math.min(dist * 0.36, 42);
  const overshoot = dir * Math.min(dist * 0.045, 4);

  let midX = dir > 0 ? (fromX + dx * 0.24) : (toX + dist * 0.16);
  let midW = Math.max(fromW, toW) + stretch;
  if (midX < pad) midX = pad;
  if (midX + midW > maxRight) midW = Math.max(toW, maxRight - midX);

  const overX = Math.max(pad, Math.min(maxRight - toW, toX + overshoot));

  const anim = thumb.animate([
    { left: `${fromX}px`, width: `${fromW}px`, transform: "scaleY(1)" },
    { left: `${midX}px`,  width: `${midW}px`,  transform: "scaleY(0.91)", offset: 0.36 },
    { left: `${overX}px`, width: `${toW}px`,   transform: "scaleY(1.03)", offset: 0.78 },
    { left: `${toX}px`,   width: `${toW}px`,   transform: "scaleY(1)" },
  ], {
    duration: 400,
    easing: "cubic-bezier(.22, 1, .36, 1)",
  });
  runningAnims.set(thumb, anim);
  anim.onfinish = () => {
    if (runningAnims.get(thumb) === anim) runningAnims.delete(thumb);
  };
}

/**
 * 桌面端磁吸幽灵悬停胶囊
 * @param {HTMLElement | null} rail
 * @param {HTMLElement | null} ghost
 * @param {string} itemSelector
 */
function attachGhostHover(rail, ghost, itemSelector) {
  if (!rail || !ghost) return;
  rail.addEventListener("pointermove", (e) => {
    if (reducedMotion()) return;
    const target = /** @type {HTMLElement | null} */ (e.target);
    const link = /** @type {HTMLElement | null} */ (target?.closest(itemSelector));
    if (!link || link.classList.contains("on")) {
      ghost.style.opacity = "0";
      return;
    }
    ghost.style.left = `${offsetLeftInRail(link, rail)}px`;
    ghost.style.width = `${link.offsetWidth}px`;
    ghost.style.opacity = "1";
  });
  rail.addEventListener("pointerleave", () => {
    ghost.style.opacity = "0";
  });
}

/** @param {HTMLElement | null} el */
function pulseIcon(el) {
  if (!el || reducedMotion()) return;
  el.classList.remove("just-activated");
  void el.offsetWidth;
  el.classList.add("just-activated");
}

/**
 * 在滑轨内提供标准 WAI-ARIA tablist 左右方向键导航（不劫持全局复习快捷键）
 * @param {HTMLElement | null} rail
 * @param {string} selector
 */
function attachRailKeyboard(rail, selector) {
  if (!rail) return;
  rail.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const items = /** @type {HTMLElement[]} */ ([...rail.querySelectorAll(selector)]);
    const idx = items.indexOf(/** @type {HTMLElement} */ (document.activeElement));
    if (idx === -1) return;
    e.preventDefault();
    const next = items[(idx + (e.key === "ArrowRight" ? 1 : -1) + items.length) % items.length];
    next.focus();
    next.click();
  });
}

export function initNavRail() {
  const topbar = document.getElementById("topbar");
  const nav = document.getElementById("nav");
  const navGhost = document.getElementById("nav-ghost");
  const navThumb = document.getElementById("nav-thumb");
  const subCollapse = document.getElementById("sub-collapse");
  const subNav = document.getElementById("sub-nav");
  const subGhost = document.getElementById("sub-ghost");
  const subThumb = document.getElementById("sub-thumb");
  const subSlot = document.getElementById("sub-slot");

  const mobileDock = document.getElementById("mobile-dock");
  const mobileCrumb = document.getElementById("mobile-crumb");
  const tabbar = document.getElementById("tabbar");
  const tabThumb = document.getElementById("tab-thumb");
  const mPullHandle = document.getElementById("m-pull-handle");
  const mSummonZone = document.getElementById("m-summon-zone");
  const mSummonBtn = document.getElementById("m-summon-btn");
  const mSubCollapse = document.getElementById("m-sub-collapse");
  const mSubNav = document.getElementById("m-sub-nav");
  const mSubThumb = document.getElementById("m-sub-thumb");
  const mSubSlot = document.getElementById("m-sub-slot");

  /** @type {Map<string, string>} 记住每个分组上次停留的子页面，便于一键返回 */
  const lastChild = new Map();
  let currentRoute = "";
  /** @type {string | null} */
  let renderedDesktopGroup = null;
  /** @type {string | null} */
  let renderedMobileGroup = null;
  /** 窄屏底部导航栏（一级 + 二级）显隐完全由操作者通过下滑收起 / 上滑呼出决定，选页不自动收起 */
  let mobileDockOpen = true;

  attachGhostHover(nav, navGhost, "a[data-group]");
  attachGhostHover(subNav, subGhost, "a[data-route]");
  attachRailKeyboard(nav, "a[data-group]");
  attachRailKeyboard(subNav, "a[data-route]");
  attachRailKeyboard(tabbar, "a[data-group]");

  // 滚动吸顶磨砂微缩态
  const onScroll = () => {
    topbar?.classList.toggle("is-scrolled", window.scrollY > 18);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /**
   * 更新移动端主滑轨与二级子滑轨的视觉焦点
   * @param {string | null} groupId
   * @param {{ instant?: boolean, dir?: number, pulse?: boolean }} [opts]
   */
  function renderMobileDockGroup(groupId, { instant = false, dir = 1, pulse = false } = {}) {
    const activeGroup = GROUPS.find((g) => g.id === groupId) || null;

    /** @type {HTMLElement | null} */
    let activeMobile = null;
    if (tabbar) {
      for (const a of tabbar.querySelectorAll("a[data-group]")) {
        const el = /** @type {HTMLElement} */ (a);
        const on = !!groupId && el.dataset.group === groupId;
        const wasOn = el.classList.contains("on");
        el.classList.toggle("on", on);
        el.setAttribute("aria-selected", String(on));
        if (on) {
          activeMobile = el;
          if (!wasOn && pulse && !instant) pulseIcon(el);
        }
      }
    }

    requestAnimationFrame(() => glideThumb(tabbar, tabThumb, activeMobile, { instant }));

    renderedMobileGroup = syncSubRail({
      slot: mSubSlot, collapse: mSubCollapse, rail: mSubNav, thumb: mSubThumb,
      group: activeGroup, renderedGroup: renderedMobileGroup, dir, instant,
      itemClass: "m-sub-item", open: mobileDockOpen && !!(activeGroup && activeGroup.children.length),
    });
  }

  /**
   * 控制窄屏底部导航栏（一级 + 二级）整体呼出与隐藏（仅由用户手势或显式按钮触发）
   * @param {boolean} open
   */
  function setMobileDockOpen(open) {
    mobileDockOpen = open;
    mobileDock?.classList.toggle("is-open", open);
    mobileDock?.setAttribute("aria-hidden", String(!open));
    mSummonZone?.classList.toggle("is-hidden", open);
    mSummonBtn?.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("m-dock-open", open);

    if (open) {
      renderMobileDockGroup(groupOf(currentRoute), { instant: true });
    } else {
      mSubCollapse?.classList.remove("is-open");
    }
  }

  // 底部呼出条：上滑呼出 + 点击呼出
  if (mSummonZone) {
    /** @type {number | null} */
    let sx = null;
    /** @type {number | null} */
    let sy = null;
    let swipedUp = false;
    let suppressSummonClickUntil = 0;

    mSummonZone.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      sx = e.clientX;
      sy = e.clientY;
      swipedUp = false;
    });
    mSummonZone.addEventListener("pointermove", (e) => {
      if (sx == null || sy == null || swipedUp) return;
      const dx = e.clientX - sx;
      const dy = e.clientY - sy;
      if (dy <= -18 && Math.abs(dy) > Math.abs(dx)) {
        swipedUp = true;
        suppressSummonClickUntil = performance.now() + 360;
        setMobileDockOpen(true);
      }
    });
    const endSummon = () => { sx = null; sy = null; swipedUp = false; };
    mSummonZone.addEventListener("pointerup", endSummon);
    mSummonZone.addEventListener("pointercancel", endSummon);

    mSummonBtn?.addEventListener("click", (e) => {
      if (performance.now() < suppressSummonClickUntil) {
        suppressSummonClickUntil = 0;
        e.preventDefault();
        return;
      }
      setMobileDockOpen(true);
    });
  }

  // 顶栏当前页胶囊点击也可手动切换呼出/收起导航栏
  mobileCrumb?.addEventListener("click", () => {
    setMobileDockOpen(!mobileDockOpen);
  });

  // 呼出态顶部「下滑收起」按钮
  mPullHandle?.addEventListener("click", () => {
    setMobileDockOpen(false);
  });

  // 呼出态底部导航栏手势：下滑收起、左右滑切换分组（选页不会自动收起，完全由操作者决定）
  if (mobileDock && tabbar) {
    /** @type {number | null} */
    let startX = null;
    /** @type {number | null} */
    let startY = null;
    let gestureHandled = false;
    let suppressClickUntil = 0;

    const armSuppressClick = () => { suppressClickUntil = performance.now() + 360; };
    const resetGesture = () => {
      startX = null;
      startY = null;
      gestureHandled = false;
    };

    mobileDock.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      startX = e.clientX;
      startY = e.clientY;
      gestureHandled = false;
    });

    mobileDock.addEventListener("pointermove", (e) => {
      if (startX == null || startY == null || gestureHandled) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      // 垂直下滑超过 22px 手动收起整个底部导航栏
      if (dy >= 22 && Math.abs(dy) > Math.abs(dx) * 1.15) {
        gestureHandled = true;
        armSuppressClick();
        setMobileDockOpen(false);
      }
    });

    mobileDock.addEventListener("pointerup", (e) => {
      if (startX == null || startY == null) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const handled = gestureHandled;
      resetGesture();
      if (handled) return;

      // 水平滑动直接切换相邻分组（保持导航栏开启状态）
      if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        armSuppressClick();
        const curG = groupOf(currentRoute) || "home";
        const idx = GROUPS.findIndex((g) => g.id === curG);
        const dir = dx < 0 ? 1 : -1;
        const nextIdx = Math.max(0, Math.min(GROUPS.length - 1, idx + dir));
        if (nextIdx === idx) return;
        const targetGroup = GROUPS[nextIdx];
        const targetRoute = lastChild.get(targetGroup.id) || targetGroup.defaultRoute;
        const meta = ROUTE_META[targetRoute];
        if (meta) location.hash = meta.href;
      }
    });

    mobileDock.addEventListener("pointercancel", resetGesture);

    mobileDock.addEventListener("click", (e) => {
      if (performance.now() < suppressClickUntil) {
        suppressClickUntil = 0;
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
  }

  // 初始化窄屏导航栏显隐状态
  setMobileDockOpen(mobileDockOpen);

  /**
   * 同步二级子滑轨内容、展开态与滑块定位
   * @param {{
   *   slot: HTMLElement | null,
   *   collapse: HTMLElement | null,
   *   rail: HTMLElement | null,
   *   thumb: HTMLElement | null,
   *   group: NavGroup | null,
   *   renderedGroup: string | null,
   *   dir: number,
   *   instant: boolean,
   *   itemClass: string,
   *   open?: boolean,
   * }} cfg
   */
  function syncSubRail({ slot, collapse, rail, thumb, group, renderedGroup, dir, instant, itemClass, open = true }) {
    if (!slot || !collapse || !rail || !thumb) return renderedGroup;
    const hasChildren = !!(group && group.children.length);
    const wasOpen = collapse.classList.contains("is-open");

    if (!hasChildren) {
      collapse.classList.remove("is-open");
      return renderedGroup;
    }

    const groupChanged = renderedGroup !== group.id;
    if (groupChanged) {
      slot.textContent = "";
      for (const route of group.children) {
        const meta = ROUTE_META[route];
        if (!meta) continue;
        const a = document.createElement("a");
        a.className = itemClass;
        a.href = meta.href;
        a.dataset.route = route;
        a.setAttribute("role", "tab");
        a.textContent = meta.label;
        slot.append(a);
      }
      if (!instant && !reducedMotion() && wasOpen && open) {
        slot.classList.remove("enter-left", "enter-right");
        void slot.offsetWidth;
        slot.classList.add(dir >= 0 ? "enter-right" : "enter-left");
      }
    }

    /** @type {HTMLElement | null} */
    let activeSub = null;
    for (const a of slot.querySelectorAll("a[data-route]")) {
      const el = /** @type {HTMLElement} */ (a);
      const on = el.dataset.route === currentRoute;
      el.classList.toggle("on", on);
      el.setAttribute("aria-selected", String(on));
      if (on) activeSub = el;
    }

    collapse.classList.toggle("is-open", open);
    if (open) {
      requestAnimationFrame(() => {
        glideThumb(rail, thumb, activeSub, { instant: instant || !wasOpen || groupChanged });
      });
    }
    return group.id;
  }

  /**
   * 同步主滑轨与二级子滑轨状态
   * @param {string} route
   * @param {{ instant?: boolean }} [opts]
   */
  function highlight(route, { instant = false } = {}) {
    const prevRoute = currentRoute;
    const prevGroupId = groupOf(prevRoute);
    const nextGroupId = groupOf(route);
    const prevIdx = GROUPS.findIndex((g) => g.id === prevGroupId);
    const nextIdx = GROUPS.findIndex((g) => g.id === nextGroupId);
    const dir = (prevIdx >= 0 && nextIdx >= 0 && prevIdx !== nextIdx)
      ? (nextIdx > prevIdx ? 1 : -1)
      : 1;

    currentRoute = route || "";
    const activeGroup = GROUPS.find((g) => g.id === nextGroupId) || null;

    // 记住该分组的当前子路由，并同步主轨按钮 href
    if (activeGroup && activeGroup.children.includes(currentRoute)) {
      lastChild.set(activeGroup.id, currentRoute);
      const href = ROUTE_META[currentRoute]?.href;
      if (href) {
        for (const a of document.querySelectorAll(`a[data-group="${activeGroup.id}"]`)) {
          /** @type {HTMLAnchorElement} */ (a).href = href;
        }
      }
    }

    // 顶部右侧快捷按钮（检索 / 设置）
    for (const a of document.querySelectorAll("#topbar .icon-pill[data-route]")) {
      const el = /** @type {HTMLElement} */ (a);
      el.classList.toggle("on", !!currentRoute && el.dataset.route === currentRoute);
    }

    // 移动端顶栏当前页小徽章
    if (mobileCrumb) {
      mobileCrumb.textContent = ROUTE_META[currentRoute]?.label || "日本語";
    }

    // 桌面主轨激活态 + 几何图标弹跳
    const routeChanged = prevRoute !== currentRoute;
    /** @type {HTMLElement | null} */
    let activeDesktop = null;
    if (nav) {
      for (const a of nav.querySelectorAll("a[data-group]")) {
        const el = /** @type {HTMLElement} */ (a);
        const on = !!nextGroupId && el.dataset.group === nextGroupId;
        const wasOn = el.classList.contains("on");
        el.classList.toggle("on", on);
        el.setAttribute("aria-selected", String(on));
        if (on) {
          activeDesktop = el;
          if (!wasOn && routeChanged && !instant) pulseIcon(el);
        }
      }
    }

    // 同步桌面端滑块与二级子轨
    requestAnimationFrame(() => {
      glideThumb(nav, navThumb, activeDesktop, { instant });
    });

    renderedDesktopGroup = syncSubRail({
      slot: subSlot, collapse: subCollapse, rail: subNav, thumb: subThumb,
      group: activeGroup, renderedGroup: renderedDesktopGroup, dir, instant, itemClass: "sub-item", open: true,
    });

    // 窄屏：选定页面不改变当前显隐状态，保持操作者手动控制；仅同步激活态与滑块动效
    renderMobileDockGroup(nextGroupId, { instant: instant || !mobileDockOpen, dir, pulse: routeChanged });
  }

  /** 窗口缩放、字体加载完成、或待复习徽标显隐后立即重对齐滑块 */
  function syncLayout() {
    const activeDesktop = /** @type {HTMLElement | null} */ (nav?.querySelector("a.on") ?? null);
    const activeSub = /** @type {HTMLElement | null} */ (subSlot?.querySelector("a.on") ?? null);
    const activeMobile = /** @type {HTMLElement | null} */ (tabbar?.querySelector("a.on") ?? null);
    const activeMSub = /** @type {HTMLElement | null} */ (mSubSlot?.querySelector("a.on") ?? null);
    requestAnimationFrame(() => {
      glideThumb(nav, navThumb, activeDesktop, { instant: true });
      glideThumb(subNav, subThumb, activeSub, { instant: true });
      glideThumb(tabbar, tabThumb, activeMobile, { instant: true });
      glideThumb(mSubNav, mSubThumb, activeMSub, { instant: true });
    });
  }

  if (typeof ResizeObserver !== "undefined") {
    const ro = new ResizeObserver(syncLayout);
    if (nav) ro.observe(nav);
    if (subNav) ro.observe(subNav);
    if (tabbar) ro.observe(tabbar);
    if (mSubNav) ro.observe(mSubNav);
  } else {
    window.addEventListener("resize", syncLayout);
  }
  window.addEventListener("resize", syncLayout, { passive: true });
  document.fonts?.ready?.then(syncLayout);
  document.fonts?.addEventListener("loadingdone", syncLayout);

  return { highlight, syncLayout };
}
