// 方案 C · 双层分组居中滑轨（Dual-Layer Kinetic Rail）
// 桌面端：顶部居中主滑轨 + 弹性展开二级子滑轨 + 磁吸幽灵悬停 + 滚动吸顶微缩
// 移动端：贴底双层导航，纵向拖动显隐，左右滑动切换分组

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
  const fromX = wasHidden ? toX : parseFloat(cs.left);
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
  attachRailKeyboard(mSubNav, "a[data-route]");

  // 滚动吸顶磨砂微缩态
  const onScroll = () => {
    topbar?.classList.toggle("is-scrolled", window.scrollY > 18);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /**
   * 更新移动端主滑轨与二级子滑轨的视觉焦点
   * @param {string | null} groupId
   * @param {{ instant?: boolean, dir?: number }} [opts]
   */
  function renderMobileDockGroup(groupId, { instant = false, dir = 1 } = {}) {
    const activeGroup = GROUPS.find((g) => g.id === groupId) || null;

    /** @type {HTMLElement | null} */
    let activeMobile = null;
    if (tabbar) {
      for (const a of tabbar.querySelectorAll("a[data-group]")) {
        const el = /** @type {HTMLElement} */ (a);
        const on = !!groupId && el.dataset.group === groupId;
        el.classList.toggle("on", on);
        el.setAttribute("aria-selected", String(on));
        if (on) activeMobile = el;
      }
    }

    requestAnimationFrame(() => glideThumb(tabbar, tabThumb, activeMobile, { instant }));

    renderedMobileGroup = syncSubRail({
      slot: mSubSlot, collapse: mSubCollapse, rail: mSubNav, thumb: mSubThumb,
      group: activeGroup, renderedGroup: renderedMobileGroup, dir, instant,
      itemClass: "m-sub-item",
    });
  }

  // 收起时保留二级栏的高度和选中项，两行一起向下退出，避免中途改变面板高度。
  function setMobileDockOpen(open) {
    mobileDockOpen = open;
    mobileDock?.classList.toggle("is-open", open);
    mobileDock?.toggleAttribute("inert", !open);
    mobileDock?.setAttribute("aria-hidden", String(!open));
    mSummonZone?.classList.toggle("is-hidden", open);
    mSummonZone?.toggleAttribute("inert", open);
    mSummonBtn?.setAttribute("aria-expanded", String(open));
  }

  mobileCrumb?.addEventListener("click", () => setMobileDockOpen(!mobileDockOpen));
  mPullHandle?.addEventListener("click", () => setMobileDockOpen(false));
  mSummonBtn?.addEventListener("click", () => setMobileDockOpen(true));

  function switchGroup(dx) {
    const current = groupOf(currentRoute) || "home";
    const index = GROUPS.findIndex(g => g.id === current);
    const next = GROUPS[index + (dx < 0 ? 1 : -1)];
    if (!next) return;
    const route = lastChild.get(next.id) || next.defaultRoute;
    location.hash = ROUTE_META[route].href;
  }

  if (mobileDock && mSummonZone) {
    const parts = [mobileDock, mSummonZone];
    /** @param {HTMLElement} surface */
    function attachSwipe(surface) {
      const opening = surface === mSummonZone;
      /** @type {{id:number, x:number, y:number, height:number, reveal:number, vertical:boolean} | null} */
      let start = null;
      let suppressUntil = 0;

      surface.addEventListener("dragstart", e => e.preventDefault());
      surface.addEventListener("pointerdown", e => {
        if (!e.isPrimary || e.button !== 0 || !(e.target instanceof Element)) return;
        // 在原始链接上捕获，普通点按仍由链接处理，手指离开面板后也能跟踪。
        const rect = mobileDock.getBoundingClientRect();
        if (!rect.height) return;
        e.target.setPointerCapture(e.pointerId);
        start = {
          id: e.pointerId, x: e.clientX, y: e.clientY, height: rect.height,
          reveal: (window.innerHeight - rect.top) / rect.height, vertical: false,
        };
        suppressUntil = 0;
      });

      surface.addEventListener("pointermove", e => {
        if (!start || e.pointerId !== start.id) return;
        const dy = e.clientY - start.y;
        if (!start.vertical) {
          if (Math.abs(dy) < 5 || Math.abs(dy) <= Math.abs(e.clientX - start.x) * 1.15) return;
          start.vertical = true;
        }
        if (reducedMotion()) return;
        const reveal = Math.max(0, Math.min(1, start.reveal - dy / start.height));
        for (const part of parts) {
          part.classList.add("is-dragging");
          part.style.setProperty("--reveal", String(reveal));
        }
      });

      /** @param {PointerEvent} e */
      function finish(e) {
        if (!start || e.pointerId !== start.id) return;
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        const vertical = start.vertical || Math.abs(dy) > Math.max(5, Math.abs(dx) * 1.15);
        start = null;
        for (const part of parts) {
          part.classList.remove("is-dragging");
          part.style.removeProperty("--reveal");
        }
        if (e.type !== "pointerup") return;
        if (vertical) {
          if (opening ? dy <= -18 : dy >= 22) setMobileDockOpen(opening);
        } else if (!opening && Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          switchGroup(dx);
        } else return;
        suppressUntil = performance.now() + 360;
      }
      surface.addEventListener("pointerup", finish);
      surface.addEventListener("pointercancel", finish);
      surface.addEventListener("lostpointercapture", finish);
      surface.addEventListener("click", e => {
        if (e.detail && performance.now() < suppressUntil) {
          e.preventDefault();
          e.stopPropagation();
        }
      }, true);
    }
    attachSwipe(mobileDock);
    attachSwipe(mSummonZone);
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
   * }} cfg
   */
  function syncSubRail({ slot, collapse, rail, thumb, group, renderedGroup, dir, instant, itemClass }) {
    if (!slot || !collapse || !rail || !thumb) return renderedGroup;
    const hasChildren = !!(group && group.children.length);
    const wasOpen = collapse.classList.contains("is-open");
    collapse.toggleAttribute("inert", !hasChildren);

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
      if (!instant && !reducedMotion() && wasOpen) {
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

    collapse.classList.add("is-open");
    requestAnimationFrame(() => {
      glideThumb(rail, thumb, activeSub, { instant: instant || !wasOpen || groupChanged });
    });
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
      group: activeGroup, renderedGroup: renderedDesktopGroup, dir, instant, itemClass: "sub-item",
    });

    // 窄屏：选定页面不改变当前显隐状态，保持操作者手动控制；仅同步激活态与滑块动效
    renderMobileDockGroup(nextGroupId, { instant: instant || !mobileDockOpen, dir });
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
