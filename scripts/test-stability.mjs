// 先运行 npm run serve，再用 node scripts/test-stability.mjs [端口]。
// 仅此浏览器测试需要 Playwright 和 Chromium。也可用 PLAYWRIGHT_CORE 指向本机已有的驱动包。
// 每个用例都创建独立的临时浏览器上下文，绝不接触日常浏览器的进度。
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || "playwright");
const baseURL = "http://127.0.0.1:" + Number(process.argv[2] ?? 8080);
let browser;
before(async () => { browser = await chromium.launch({ executablePath: process.env.CHROME_BIN }); });
after(async () => { await browser?.close(); });

function scenario(name, run) {
  test(name, { timeout: 30000 }, async () => {
    const context = await browser.newContext({ baseURL });
    try {
      const page = await context.newPage();
      // 同源空白起点，避免首页提前读取课程数据。
      await page.goto("/manifest.json");
      await run(page, context);
    } finally {
      await context.close();
    }
  });
}

scenario("铁路剧情不覆盖桌面主导航，主按钮使用深色字", async page => {
  await page.route("https://**/*", r => r.abort());
  await page.goto("/#/unit/u032");
  await page.locator(".rail-head .rail-track").waitFor();
  const style = selector => page.locator(selector).evaluate(el => {
    const s = getComputedStyle(el);
    return [s.backgroundColor, s.backgroundImage, s.color];
  });
  assert.deepEqual((await style("#nav")).slice(0, 2), ["rgb(21, 27, 49)", "none"]);
  assert.match((await style(".rail-head .rail-track"))[1], /linear-gradient/);
  assert.equal((await style("#start-practice"))[2], "rgb(21, 27, 49)");
});

scenario("精确词条可从检索直达词汇表，拓展词会自动展开", async page => {
  await page.route("https://**/*", r => r.abort());
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#/search");
  const input = page.locator(".search-box");
  await input.fill("子");
  await page.locator(".search-row").first().locator('a[href^="#/unit/u046/"]').waitFor();
  await input.fill("乗せる");
  await page.locator('.search-row a[href^="#/unit/u136/"]').click();
  await page.locator(".vocab-table tr:focus").waitFor();
  assert.match(await page.locator("tr:focus").innerText(), /乗せる/);
  assert.ok(await page.locator("tr:focus").evaluate(row => {
    const box = row.getBoundingClientRect();
    return box.top > 70 && box.bottom < innerHeight - 140;
  }));
  await page.goto("/#/unit/u002/400c07d0d8");
  await page.locator(".lesson-extra[open] .lesson-word:focus").waitFor();
  assert.match(await page.locator(".lesson-word:focus").innerText(), /色/);
});

scenario("课内跳转不重开练习、不自动完成，快捷键随页面退出", async page => {
  await page.route("https://**/*", r => r.abort());
  await page.goto("/#/unit/u136");
  await page.locator(".lesson-nav").waitFor();
  await page.keyboard.press("Alt+p");
  await page.locator("#start-practice:focus").click();
  const first = await page.locator(".ex-card").elementHandle();
  await page.locator(".lesson-nav").getByText("词汇").click();
  await page.locator("#words:focus").waitFor();
  await page.locator(".lesson-nav").getByText("练习").click();
  assert.ok(await first.evaluate(node => node.isConnected));
  assert.ok(await page.locator(".foot-nav button").isEnabled());
  await page.goto("/#/unit/u000/practice");
  await page.locator("#start-practice:focus").waitFor();
  await page.goto("/#/search");
  await page.locator(".search-box").focus();
  await page.keyboard.press("Alt+p");
  assert.equal(await page.locator(".search-box:focus").count(), 1);
});

scenario("语法标题的括号说明在手册、课程索引和课文中均为简体中文", async (page) => {
  const titles = await page.evaluate(async () => {
    const { getJSON } = await import("/assets/core/resources.js");
    const [grammar, index, unit] = await Promise.all([
      getJSON("/data/grammar.json"), getJSON("/data/index.json"), getJSON("/data/units/u004.json"),
    ]);
    return [grammar.map(g => g.pattern), index.flatMap(u => u.g), unit.grammar.map(g => g.pattern)];
  });
  for (const patterns of titles) {
    assert.ok(patterns.includes("〜が（主语）"));
    assert.deepEqual(patterns.filter(p => /（[^）]*[a-z]/i.test(p)), []);
  }
  assert.ok(titles[0].includes("〜に（时间）"));
  assert.ok(titles[0].includes("〜に（目的地）"));
  assert.ok(titles[0].includes("〜に（存在地点）"));
});

scenario("语法详情全量中文说明和例句译文，窄屏接续可换行", async page => {
  await page.route("https://**/*", r => r.abort());
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/#/grammar/wa", { waitUntil: "domcontentloaded" });
  const body = page.locator(".acc.open .acc-body");
  await body.waitFor();
  const detail = await body.innerText();
  assert.doesNotMatch(detail, /[a-z]/i);
  for (const label of ["名词", "助词", "话题", "易错点", "我是学生。", "今天天气很好。", "这本书很有趣。"]) {
    assert.ok(detail.includes(label), label);
  }
  const errors = await page.evaluate(async () => {
    const { getJSON } = await import("/assets/core/resources.js");
    const list = await getJSON("data/grammar.json");
    const failed = [];
    for (const g of list) {
      const fields = [g.formation, ...g.tags, g.zh.note, ...g.zh.counter, ...g.examples.map(e => e.zh)];
      if (fields.some(t => !t || /[a-z]/i.test(t))) failed.push(g.id);
    }
    const longest = list.sort((a, b) => b.formation.length - a.formation.length)[0];
    const item = document.querySelector('[data-gid="' + longest.id + '"]');
    item.querySelector(".acc-head").click();
    if (item.scrollWidth > item.clientWidth + 1) failed.push("接续溢出");
    return failed;
  });
  assert.deepEqual(errors, []);
});

scenario("手机导航贴底，拖动时同步淡入淡出，收放不跳页也不改变课程", async page => {
  await page.route("https://**/*", route => route.abort());
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#/unit/u002", { waitUntil: "domcontentloaded" });
  await page.locator(".foot-nav").waitFor();
  const panel = page.locator("#mobile-dock");
  const settle = () => page.evaluate(async () => {
    for (const element of document.querySelectorAll("#mobile-dock, #m-summon-zone, #m-sub-collapse")) {
      await Promise.allSettled(element.getAnimations().map(a => a.finished));
    }
  });
  const state = () => panel.evaluate(el => {
    const rect = el.getBoundingClientRect();
    return { y: rect.y, bottom: rect.bottom, alpha: Number(getComputedStyle(el).opacity), scrollY };
  });
  await settle();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const open = await state();
  assert.equal(open.bottom, 844);
  await page.mouse.move(195, open.y + 10);
  await page.mouse.down();
  await page.mouse.move(195, open.y + 65, { steps: 5 });
  const down = await state();
  assert.ok(down.y > open.y && down.alpha > 0 && down.alpha < 1);
  await page.mouse.up();
  await settle();
  const closed = await state();
  assert.equal(closed.alpha, 0);
  assert.equal(closed.scrollY, open.scrollY);
  // 从距底边 60px 的透明区域起滑，避开底部系统手势。
  const startY = page.viewportSize().height - 60;
  const button = await page.locator("#m-summon-btn").boundingBox();
  assert.ok(startY < button.y);
  assert.equal(await page.evaluate(y => document.elementFromPoint(195, y).id, startY), "m-summon-zone");
  await page.mouse.move(195, startY);
  await page.mouse.down();
  await page.mouse.move(195, startY - 64, { steps: 5 });
  const up = await state();
  assert.ok(up.y < closed.y && up.alpha > 0 && up.alpha < 1);
  await page.mouse.up();
  await settle();
  assert.deepEqual(await state(), open);
  assert.equal(new URL(page.url()).hash, "#/unit/u002");
  await page.locator("#m-sub-slot [data-route=kana]").click();
  await page.waitForURL("**/#/kana");
  assert.equal(await panel.getAttribute("aria-hidden"), "false");
});

scenario("手机收起导航后，呼出按钮始终贴底且不被安全区撑高", async (page, context) => {
  await page.route("https://**/*", route => route.abort());
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const session = await context.newCDPSession(page);
  await page.goto("/#/units", { waitUntil: "domcontentloaded" });
  const button = page.locator("#m-summon-btn");
  await page.locator("#m-pull-handle").click();
  let baseHeight;
  for (const bottom of [0, 21, 34, 50]) {
    await session.send("Emulation.setSafeAreaInsetsOverride", { insets: { bottom } });
    const box = await button.boundingBox();
    baseHeight ??= box.height;
    assert.equal(box.height, baseHeight);
    assert.equal(box.y + box.height, page.viewportSize().height);
  }
  await button.click();
  assert.equal(await page.locator("#mobile-dock").getAttribute("aria-hidden"), "false");
});

scenario("手机语法手册按需展开，过滤、收藏与深链仍能打开同一条", async page => {
  await page.route("https://**/*", r => r.abort());
  await page.setViewportSize({ width: 436, height: 789 });
  await page.goto("/#/grammar", { waitUntil: "domcontentloaded" });
  const item = page.locator('[data-gid="ga-subject"]');
  await item.waitFor();
  assert.equal(await page.locator(".acc-body").count(), 0);
  await page.locator(".search-box").fill("〜が（主语）");
  assert.equal(await page.locator(".acc:visible").count(), 1);
  await item.locator(".fav-btn").click();
  assert.equal(await item.locator(".acc-body").count(), 0);
  for (let i = 0; i < 3; i++) await item.locator(".acc-head").click();
  assert.equal(await page.locator(".acc-body").count(), 1);
  await item.locator(".sentence").first().waitFor();
  await page.evaluate(() => { location.hash = "#/favorites"; });
  await page.locator('a[href="#/grammar/ga-subject"]').click();
  await item.locator(".acc-body").waitFor();
  assert.equal(await page.locator(".acc-body").count(), 1);
});

scenario("课程地图默认逐层收起，只创建展开篇章的卡片，重新展开没有重复", async page => {
  await page.route("https://**/*", r => r.abort());
  await page.setViewportSize({ width: 390, height: 789 });
  await page.evaluate(() => localStorage.setItem("phaseOpen:s1", "1"));
  await page.goto("/#/units", { waitUntil: "domcontentloaded" });
  const block = page.locator(".phase-block").first();
  const head = block.locator(".phase-head");
  await head.waitFor();
  assert.equal(await page.locator(".phase-block.open, .unit-card").count(), 0);
  assert.equal(await head.getAttribute("aria-current"), "step");
  assert.equal(await page.getByRole("link", { name: "继续学习", exact: true }).getAttribute("href"), "#/unit/u000");
  assert.doesNotMatch(await page.locator("#main").innerText(), /每幕的目标等级仅供参考/);
  await head.click();
  assert.equal(await block.locator(".chapter[open], .unit-card").count(), 0);
  const chapter = block.locator(".chapter > summary[aria-current]");
  await chapter.click();
  await block.locator('.unit-card[aria-current][href="#/unit/u000"]').waitFor();
  const count = await block.locator(".unit-card").count();
  assert.ok(count > 0);
  await head.click();
  await head.click();
  assert.equal(await block.locator(".chapter[open]").count(), 0);
  await chapter.click();
  await block.locator(".unit-card").first().waitFor();
  assert.equal(await block.locator(".unit-card").count(), count);
  await page.reload({ waitUntil: "domcontentloaded" });
  await head.waitFor();
  assert.equal(await page.locator(".phase-block.open").count(), 0);
});

scenario("当前幕、篇、课与继续学习一致，指定篇章链接不改变进度", async page => {
  await page.route("https://**/*", r => r.abort());
  await page.setViewportSize({ width: 320, height: 740 });
  await page.evaluate(async () => {
    const { ensureUnitCards } = await import("/assets/srs.js");
    for (let n = 0; n < 34; n++) await ensureUnitCards("u" + String(n).padStart(3, "0"), []);
  });
  await page.goto("/#/units/c01", { waitUntil: "domcontentloaded" });
  await page.locator(".chapter[open] .unit-card").first().waitFor();
  assert.equal(await page.locator(".phase-block.open").count(), 1);
  assert.equal(await page.locator(".chapter[open]").count(), 1);
  assert.equal(await page.locator(".chapter > summary[aria-current]").count(), 0);
  const current = page.locator(".phase-block.is-current");
  assert.equal(await current.getAttribute("data-order"), "2");
  await current.locator(".phase-head").click();
  const chapter = current.locator(".chapter > summary[aria-current]");
  assert.match(await chapter.innerText(), /04[\s\S]*2\/10 课/);
  await chapter.click();
  const unit = current.locator(".unit-card[aria-current]");
  await unit.waitFor();
  assert.equal(await unit.getAttribute("href"), "#/unit/u034");
  assert.equal(await page.locator(".map-resume").getAttribute("href"), await unit.getAttribute("href"));
  await page.locator(".map-resume").click();
  await page.waitForURL("**/#/unit/u034");
});

scenario("导航徽标和页面共用当次数据，每张表最多一次全量读取", async page => {
  await page.route("https://**/*", r => r.abort());
  await page.addInitScript(() => {
    window.reads = {};
    const original = IDBObjectStore.prototype.getAll;
    IDBObjectStore.prototype.getAll = function (...args) {
      window.reads[this.name] = (window.reads[this.name] || 0) + 1;
      return original.apply(this, args);
    };
  });
  const counts = {};
  for (const [path, selector] of [["", ".start-card"], ["units", ".phase-head"], ["unit/u002", ".foot-nav"], ["review", "h1.page"], ["settings", ".theme-row"]]) {
    await page.goto("/index.html?test=" + path + "#/" + path, { waitUntil: "domcontentloaded" });
    await page.locator("#main " + selector).first().waitFor();
    counts[path] = await page.evaluate(() => window.reads);
  }
  assert.deepEqual(counts, {
    "": { cards: 1, units: 1 }, units: { cards: 1, units: 1 }, "unit/u002": { cards: 1 },
    review: { cards: 1 }, settings: { cards: 1, units: 1 },
  });
});

scenario("词表延迟或加载失败时首页仍可用，每日一词可重试", async page => {
  await page.route("https://**/*", r => r.abort());
  let release;
  const held = new Promise(resolve => { release = resolve; });
  await page.route("**/data/words-lite.json", async route => {
    await held;
    await route.abort();
  }, { times: 1 });
  await page.goto("/#/", { waitUntil: "domcontentloaded" });
  try {
    await page.locator(".start-card").waitFor({ timeout: 3000 });
    await page.locator(".stamp-card").waitFor();
  } finally { release(); }
  await page.locator(".wort-card").getByText("重试").click();
  await page.locator(".wort-card .wbig").waitFor();
});

scenario("空复习队列不下载词表", async page => {
  let requests = 0;
  page.on("request", r => { if (r.url().endsWith("/words-lite.json")) requests++; });
  await page.route("https://**/*", r => r.abort());
  await page.goto("/#/review", { waitUntil: "domcontentloaded" });
  await page.getByText("今天没有要复习的", { exact: true }).waitFor();
  assert.equal(requests, 0);
});

scenario("双击下一题不会跳题或重复结算", async (page) => {
  await page.evaluate(async () => {
    const { runExercises } = await import("/assets/exercises.js");
    const drill = { type: "particle", sentence: "私（ ）学生です", options: ["は", "を"], answer: "は" };
    window.scores = [];
    runExercises(document.body, [drill, drill], { onFinish: (score) => window.scores.push(score) });
  });
  for (const [i, option] of ["は", "を"].entries()) {
    await page.getByRole("button", { name: option, exact: true }).click();
    await page.getByText("下一题 →").dblclick();
    await page.locator(i === 0 ? ".ex-result, .badge:text-is('2 / 2')" : ".ex-result").first().waitFor();
    if (i === 0) assert.deepEqual(await page.evaluate(() => window.scores), []);
  }
  assert.deepEqual(await page.evaluate(() => window.scores), [50]);
});

scenario("最后一题提交后立即切页，成绩仍只保存一次", async (page) => {
  const scores = await page.evaluate(async () => {
    const { runExercises } = await import("/assets/exercises.js");
    const { saveScore, unitProgress } = await import("/assets/domain/progress.js");
    const controller = new AbortController();
    const writes = [];
    runExercises(document.body, [{ type: "particle", sentence: "私（ ）学生です", options: ["は"], answer: "は" }], {
      signal: controller.signal,
      onFinish: score => writes.push(saveScore("u002", score)),
    });
    document.querySelector(".ex-opt").click();
    document.querySelector(".ex-card .primary").click();
    controller.abort();
    await Promise.all(writes);
    const record = (await unitProgress()).get("u002");
    return [record?.attempts, record?.best];
  });
  assert.deepEqual(scores, [1, 100]);
});

scenario("断网导致 JSON 加载失败，恢复后可再次请求", async (page, context) => {
  const load = () => page.evaluate(async () => {
    const { getJSON } = await import("/assets/lib.js");
    return getJSON("/data/index.json").then(list => list[0].id, () => null);
  });
  await page.evaluate(async () => { await import("/assets/lib.js"); });
  await context.setOffline(true);
  assert.equal(await load(), null);
  await context.setOffline(false);
  assert.equal(await load(), "u000");
});

scenario("刚安装完就断网，主屏入口及八份基础数据都可用", async (page, context) => {
  await page.evaluate(async () => {
    await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise(resolve => navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true }));
    }
  });
  await context.setOffline(true);
  const missing = await page.evaluate(async () => {
    const names = ["index", "words-lite", "grammar", "phrases", "kana", "listening", "curriculum-stages", "challenges"];
    const failed = [];
    for (const name of names) {
      try { await (await fetch("/data/" + name + ".json")).json(); }
      catch { failed.push(name); }
    }
    return failed;
  });
  assert.deepEqual(missing, []);
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.locator(".start-card").waitFor();
  await page.evaluate(() => { location.hash = "#/settings"; });
  await page.getByText("导出进度", { exact: true }).waitFor();
  await page.evaluate(() => { location.hash = "#/review"; });
  await page.getByText("今天没有要复习的", { exact: true }).waitFor();
});

scenario("旧版数据库入口仍可批量写入、按键读写和清空", async (page) => {
  const result = await page.evaluate(async () => {
    const { idbPut, idbGet, idbBulkPut, idbAll, idbClear } = await import("/assets/lib.js");
    const batch = await idbBulkPut("units", [{ id: "u001" }, { id: "u002" }]);
    const key = await idbPut("units", { id: "u001", doneAt: "2026-12-16" });
    const row = await idbGet("units", key);
    const count = (await idbAll("units")).length;
    const cleared = await idbClear("units");
    return [batch, key, row.doneAt, count, cleared, (await idbAll("units")).length];
  });
  assert.deepEqual(result, [true, "u001", "2026-12-16", 2, true, 0]);
});

scenario("损坏的备份不能覆盖已复习的卡片", async (page) => {
  const results = await page.evaluate(async () => {
    const s = await import("/assets/srs.js");
    await s.ensureUnitCards("u001", ["c7ce54ee76"]);
    const backup = JSON.parse(await s.exportProgress());
    await s.rate((await s.allCards())[0], s.Rating.Good);
    const original = await s.exportProgress();
    const invalid = [
      { ...backup, units: {} },
      { ...backup, version: 99 },
      { ...backup, units: [{ id: "u001", doneAt: "bad" }] },
      { ...backup, cards: [...backup.cards, ...backup.cards] },
      ...[{ due: "bad" }, { state: 8 }, { reps: -1 }, { stability: null }].map(change => ({
        ...backup, cards: backup.cards.map(row => ({ ...row, card: { ...row.card, ...change } })),
      })),
    ];
    const failed = [];
    for (const [i, data] of invalid.entries()) {
      const rejected = await s.importProgress(JSON.stringify(data)).then(() => false, () => true);
      if (!rejected || (await s.allCards())[0].card.reps !== 1) {
        failed.push(i);
        await s.importProgress(original);
      }
    }
    return failed;
  });
  assert.deepEqual(results, []);
});

scenario("v2 备份保留复习状态、成绩、任务和打卡，导入后可继续评分", async (page) => {
  const result = await page.evaluate(async () => {
    const s = await import("/assets/srs.js");
    await s.ensureUnitCards("u001", ["c7ce54ee76", "b1fe000000"]);
    await s.saveScore("u001", 85);
    await s.markTask("u001");
    await s.rate((await s.allCards())[0], s.Rating.Good);
    const backup = await s.exportProgress();
    await s.clearProgress();
    await s.ensureUnitCards("u000", []);
    const n = await s.importProgress(backup);
    const progress = await s.unitProgress();
    const updated = await s.rate((await s.allCards())[0], s.Rating.Good);
    return [n, progress.get("u000").done, progress.get("u001").best,
      progress.get("u001").taskDone, (await s.checkinState()).today, updated.reps];
  });
  assert.deepEqual(result, [2, true, 85, true, true, 2]);
});

scenario("并发完成只执行一次，换课遇到旧词也不重置卡片", async (page) => {
  const result = await page.evaluate(async () => {
    const s = await import("/assets/srs.js");
    const complete = () => s.ensureUnitCards("u001", ["c7ce54ee76"]);
    const attempts = await Promise.all([complete(), complete()]);
    await s.rate((await s.allCards())[0], s.Rating.Good);
    const extra = await s.ensureUnitCards("u002", ["c7ce54ee76"]);
    return [attempts.filter(a => !a.existed).length, extra.added, (await s.allCards())[0].card.reps];
  });
  assert.deepEqual(result, [1, 0, 1]);
});

scenario("完成、评分、导入、清空遇到写入失败都要回滚", async (page) => {
  const result = await page.evaluate(async () => {
    const s = await import("/assets/srs.js");
    const { idbAll } = await import("/assets/lib.js");
    const snapshot = async () => JSON.stringify(await Promise.all(["cards", "units", "logs"].map(idbAll)));
    // 第二张表拒绝写入，检查真实 IndexedDB 中第一张表也没有变化。
    async function rolledBack(store, method, action) {
      const before = await snapshot();
      const original = IDBObjectStore.prototype[method];
      IDBObjectStore.prototype[method] = function (...args) {
        if (this.name === store) throw new Error("模拟写入失败");
        return original.apply(this, args);
      };
      try {
        await action();
        return false;
      } catch {
        return before === await snapshot();
      } finally {
        IDBObjectStore.prototype[method] = original;
      }
    }
    const complete = () => s.ensureUnitCards("u001", ["c7ce54ee76"]);
    const finish = await rolledBack("units", "put", complete);
    await complete();
    const [row] = await s.allCards();
    const rate = await rolledBack("logs", "put", () => s.rate(row, s.Rating.Good));
    const backup = await s.exportProgress();
    await s.clearProgress();
    const restore = await rolledBack("units", "put", () => s.importProgress(backup));
    await s.importProgress(backup);
    const clear = await rolledBack("units", "clear", () => s.clearProgress());
    return { finish, rate, restore, clear };
  });
  assert.deepEqual(result, { finish: true, rate: true, restore: true, clear: true });
});

scenario("并发打卡只记录一次，并发保存成绩保留两次尝试和最高分", async (page) => {
  const result = await page.evaluate(async () => {
    const s = await import("/assets/srs.js");
    const marks = await Promise.all([s.checkinToday(), s.checkinToday()]);
    await Promise.all([s.saveScore("u001", 85), s.saveScore("u001", 40)]);
    const progress = (await s.unitProgress()).get("u001");
    return [marks.filter(m => m.created).length, progress.attempts, progress.best];
  });
  assert.deepEqual(result, [1, 2, 85]);
});

scenario("写请求成功后事务被取消，调用方也能收到失败", async (page) => {
  const result = await page.evaluate(async () => {
    const s = await import("/assets/srs.js");
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      const request = put.apply(this, args);
      request.addEventListener("success", () => this.transaction.abort());
      return request;
    };
    return s.markTask("u001").then(() => "成功", () => "失败");
  });
  assert.equal(result, "失败");
});

scenario("复习评分写入失败后留在原卡，可以重新评分", async (page) => {
  await page.evaluate(async () => {
    const s = await import("/assets/srs.js");
    await s.ensureUnitCards("u180", ["c7ce54ee76"]);
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name === "logs") {
        IDBObjectStore.prototype.put = put;
        throw new Error("模拟写入失败");
      }
      return put.apply(this, args);
    };
    const { render } = await import("/assets/review.js");
    await render(document.body);
  });
  await page.locator(".fc-flip-trigger").click();
  await page.locator(".fg-good").click();
  await page.getByText(/评分未保存/).waitFor({ timeout: 2000 });
  await page.locator(".fg-good").click();
  await page.locator(".ex-result").waitFor({ timeout: 2000 });
  assert.equal(await page.evaluate(async () => {
    const { idbAll } = await import("/assets/lib.js");
    return (await idbAll("logs")).length;
  }), 1);
});

scenario("首课看车站标识、遮住译文、按指示辨路", async page => {
  await page.route("https://**/*", r => r.abort());
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/#/unit/u001", { waitUntil: "domcontentloaded" });
  await page.locator(".station-sign").first().waitFor();
  const directions = page.locator(".station-signs").first().locator(".direction");
  const exercise = page.locator(".sign-challenge");
  assert.deepEqual(await directions.allTextContents(), ["←", "→", "↑"]);
  await exercise.getByText("对调两个箭头").click();
  assert.deepEqual(await exercise.locator(".direction").allTextContents(), ["→", "←", "↑"]);
  assert.deepEqual(await directions.allTextContents(), ["←", "→", "↑"]);
  await exercise.locator("summary").click();
  assert.match(await exercise.innerText(), /出口は左です/);
  await exercise.getByText("还原指示牌").click();
  assert.equal(await exercise.locator("summary").isVisible(), false);
  assert.equal(await page.locator(".dialogue .dline").count(), 6);
  assert.equal(await page.locator(".lesson-word").count(), 20);
  assert.equal(await page.locator(".dialogue .zh:visible").count(), 0);
  await page.getByText("显示中文", { exact: true }).click();
  assert.equal(await page.locator(".dialogue .zh:visible").count(), 6);
  assert.match(await page.locator(".dialogue").innerText(), /出口在右边/);
  await page.getByText("遮住中文", { exact: true }).click();
  assert.equal(await page.locator(".dialogue .zh:visible").count(), 0);
  await page.getByText("开始练习", { exact: true }).click();
  await page.getByRole("button", { name: "出口 →", exact: true }).click();
  assert.match(await page.locator(".ex-feedback.ok").innerText(), /箭头向右/);
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 320);
});

scenario("手机只显示 JLPT 等级，重新进入情境对话时默认遮住中文", async page => {
  await page.route("https://**/*", r => r.abort());
  await page.setViewportSize({ width: 436, height: 789 });
  const otherLevels = /CEFR|Pre-A1|\b[ABC][12]\b/i;
  await page.goto("/#/", { waitUntil: "domcontentloaded" });
  await page.locator(".map-row").first().waitFor();
  assert.doesNotMatch(await page.locator(".passport").innerText(), otherLevels);
  assert.doesNotMatch(await page.locator(".map-card").innerText(), otherLevels);
  await page.goto("/#/units");
  const badges = page.locator(".phase-head .badge:not(.goal-end-badge):not(.goshuin-badge)");
  await badges.first().waitFor();
  assert.equal(await badges.count(), 9);
  assert.equal(await badges.first().innerText(), "≈ N5 启蒙");
  for (const text of await badges.allTextContents()) {
    assert.match(text, /N[1-5]/);
    assert.doesNotMatch(text, otherLevels);
  }
  await page.goto("/#/unit/u011");
  const dialogue = page.locator(".dialogue").first();
  for (let i = 0; i < 2; i++) {
    if (i) await page.reload({ waitUntil: "domcontentloaded" });
    await dialogue.waitFor();
    assert.equal(await dialogue.locator(".dline .jp:visible").count(), 4);
    assert.equal(await dialogue.locator(".zh:visible").count(), 0);
    await dialogue.getByRole("button", { name: "显示中文" }).click();
    assert.equal(await dialogue.locator(".zh:visible").count(), 4);
  }
});

async function mobileLesson(page) {
  await page.setViewportSize({ width: 436, height: 789 });
  await page.addStyleTag({ url: "/assets/app.css" });
  await page.evaluate(async () => {
    document.body.innerHTML = '<div id="app"><aside id="sidebar" style="height:62px"></aside><main id="main"></main></div>';
    const { getJSON } = await import("/assets/lib.js");
    const { runExercises } = await import("/assets/exercises.js");
    window.unit = await getJSON("data/units/u002.json");
    window.scores = [];
    window.start = drills => runExercises(document.querySelector("main"), drills,
      { onFinish: pct => window.scores.push(pct) });
  });
}

scenario("手机闪卡的长注音不挤偏正面，翻面后例句不越界", async (page) => {
  await mobileLesson(page);
  await page.evaluate(async () => {
    const s = await import("/assets/srs.js");
    await s.ensureUnitCards("u002", ["0677219947"]);
    await (await import("/assets/review.js")).render(document.querySelector("main"));
  });
  await page.locator(".fc-ex").waitFor({ state: "attached" });
  for (const width of [436, 375, 320]) {
    await page.setViewportSize({ width, height: 789 });
    const metrics = await page.evaluate(() => {
      const rect = sel => document.querySelector(sel).getBoundingClientRect();
      const word = rect(".fc-front .w");
      const example = document.querySelector(".fc-ex");
      return [Math.round(word.left + word.width / 2), rect(".fc-face").width, example.scrollWidth - example.clientWidth];
    });
    assert.equal(metrics[0], Math.round(width / 2));
    assert.equal(metrics[1], width - 24);
    assert.ok(metrics[2] <= 1);
  }
  await page.setViewportSize({ width: 320, height: 640 });
  const visibleBottom = async selector => page.locator(selector).evaluate(el => el.getBoundingClientRect().bottom);
  assert.ok(await visibleBottom(".fc-flip-trigger") <= 640 - 55);
  await page.locator(".fc-flip-trigger").click();
  assert.ok(await visibleBottom(".fc-grade") <= 640 - 55);
});

scenario("手机翻卡只播放一次单词录音，无录音用日语读音", async (page) => {
  await mobileLesson(page);
  await page.evaluate(async () => {
    window.played = [];
    HTMLMediaElement.prototype.play = function () { played.push(decodeURI(this.src)); return Promise.resolve(); };
    speechSynthesis.getVoices = () => [{ lang: "ja-JP", name: "test" }];
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
    speechSynthesis.speak = u => { if (u.text.trim()) played.push(u.text); };
    const s = await import("/assets/srs.js");
    await s.ensureUnitCards("u002", ["0677219947"]);
    const words = await (await import("/assets/lib.js")).getJSON("data/words-lite.json");
    const other = words.find(w => !w.a && w.r && w.r !== w.w && w.i > "0677219947");
    window.reading = other.r;
    await s.ensureUnitCards(other.u, [other.i]);
    await (await import("/assets/review.js")).render(document.querySelector("main"));
  });
  await page.locator(".fc-flip-trigger").click();
  await page.keyboard.press("Space");
  const played = await page.evaluate(() => window.played);
  assert.equal(played.length, 1);
  assert.match(played[0], /十日.*mp3$/);
  await page.locator(".fg-good").click();
  await page.locator(".fc-front .w").click();
  assert.deepEqual(await page.evaluate(() => window.played.slice(1)), [await page.evaluate(() => window.reading)]);
});

scenario("手机课程的词性和中文译文用简体，日语原文保持原样", async (page) => {
  await mobileLesson(page);
  await page.evaluate(async () => {
    const { localizeData } = await import("/assets/chinese.js");
    const sample = { sentences: [{ zh: "他是醫生嗎？" }], drills: [] };
    window.translated = localizeData("data/units/u002.json", sample).sentences[0].zh;
    const { words } = await (await fetch("data/units/u006.json")).json();
    const { pos } = words.find(w => w.w === "ある");
    start([{ type: "conjugate", prompt: "ある", reading: "ある", ask: "ます形", pos, answer: "あります" }]);
  });
  assert.match(await page.locator(".ex-prompt").innerText(), /一类自动词.*辅助动词/);
  assert.equal(await page.evaluate(() => window.translated), "他是医生吗？");
  assert.equal(await page.evaluate(async () => {
    const original = await (await fetch("data/units/u002.json")).json();
    return unit.sentences.every((s, i) => s.ja === original.sentences[i].ja);
  }), true);
});

scenario("手机配对逐行对齐、标记对应编号，重新分配不会重复占用", async (page) => {
  await mobileLesson(page);
  await page.evaluate(() => start([unit.drills.find(d => d.type === "match")]));
  const grid = page.locator(".match-grid");
  const [[word], [otherWord, meaning]] = await page.evaluate(() => unit.drills.find(d => d.type === "match").pairs);
  const left = grid.getByText(word, { exact: true });
  const other = grid.getByText(otherWord, { exact: true });
  const right = grid.getByText(meaning, { exact: true });
  await left.click();
  await right.click();
  assert.deepEqual(await grid.locator(".paired .pair-id").allTextContents(), ["1", "1"]);
  await other.click();
  await right.click();
  assert.deepEqual(await grid.locator(".paired .pair-id").allTextContents(), ["2", "2"]);
  for (const width of [436, 320]) {
    await page.setViewportSize({ width, height: 789 });
    const boxes = await grid.locator("button").evaluateAll(btns => btns.map(b => b.getBoundingClientRect().toJSON()));
    for (let i = 0; i < boxes.length; i += 2) {
      assert.equal(boxes[i].top, boxes[i + 1].top);
      assert.equal(boxes[i].height, boxes[i + 1].height);
      assert.ok(boxes[i].left >= 12 && boxes[i + 1].right <= width - 12);
    }
  }
  await right.click();
  assert.equal(await grid.locator(".paired").count(), 0);
  for (const [word, meaning] of await page.evaluate(() => unit.drills.find(d => d.type === "match").pairs)) {
    await grid.getByText(word, { exact: true }).click();
    await grid.getByText(meaning, { exact: true }).click();
  }
  await page.getByText("检查", { exact: true }).click();
  assert.equal(await grid.locator(".right").count(), 10);
  assert.equal(await grid.locator(".pair-id").first().innerText(), "1");
  assert.deepEqual((await grid.locator(".pair-id").allTextContents()).sort(), [..."1122334455"]);
});

scenario("手机中译日最后出题，上一题可改答且只按最终答案计分", async (page) => {
  await mobileLesson(page);
  await page.evaluate(() => start(unit.drills));
  const correct = await page.evaluate(() => {
    const reply = unit.drills.find(d => d.typeLabel === "接一句");
    start([unit.drills.find(d => d.type === "zh2ja"), reply]);
    return reply.answer;
  });
  assert.match(await page.locator(".badge").last().innerText(), /接一句/);
  const options = page.locator(".opts button");
  const wrong = (await options.allTextContents()).find(x => x !== correct);
  await page.getByRole("button", { name: wrong, exact: true }).click();
  await page.getByText("下一题 →").click();
  await page.locator("textarea").waitFor();
  await page.getByText("上一题", { exact: false }).click();
  await page.getByRole("button", { name: correct, exact: true }).click();
  await page.getByText("下一题 →").click();
  await page.getByText("看答案", { exact: true }).click();
  await page.getByText("我写对了").click();
  await page.getByText("下一题 →").click();
  await page.locator(".ex-result").waitFor();
  assert.deepEqual(await page.evaluate(() => window.scores), [100]);
});

scenario("延迟返回的课程不改写当前页标题", async page => {
  let release;
  const wait = new Promise(resolve => { release = resolve; });
  await page.route("https://**/*", route => route.abort());
  await page.route("**/data/units/u002.json", async route => { await wait; await route.continue(); });
  const requested = page.waitForRequest("**/data/units/u002.json");
  await page.goto("/#/unit/u002", { waitUntil: "domcontentloaded" });
  await requested;
  await page.evaluate(() => { location.hash = "#/settings"; });
  await page.locator(".set-group").first().waitFor();
  const title = await page.title();
  release();
  await page.evaluate(async () => {
    const { getJSON } = await import("/assets/lib.js");
    await getJSON("data/units/u002.json");
    await new Promise(resolve => setTimeout(resolve, 120));
  });
  assert.equal(await page.title(), title);
});

scenario("离开练习立即停止正在使用的麦克风", async page => {
  await mobileLesson(page);
  const stopped = await page.evaluate(async () => {
    let aborted = 0;
    window.SpeechRecognition = class { start() {} abort() { aborted++; } };
    const { runExercises } = await import("/assets/exercises.js");
    const controller = new AbortController();
    const main = document.querySelector("main");
    runExercises(main, [unit.drills.find(d => d.type === "speak")], { signal: controller.signal });
    [...main.querySelectorAll("button")].find(b => b.textContent.includes("🎤")).click();
    controller.abort();
    return aborted;
  });
  assert.equal(stopped, 1);
});

scenario("离开阅读库时关闭词义浮窗", async page => {
  await page.route("https://**/*", route => route.abort());
  await page.goto("/#/reading", { waitUntil: "domcontentloaded" });
  await page.locator(".rd-card").nth(1).click();
  await page.locator(".gl").first().click();
  await page.locator(".gl-bubble").waitFor();
  await page.evaluate(() => { location.hash = "#/about"; });
  await page.waitForSelector("#main h1");
  assert.equal(await page.locator(".gl-bubble").count(), 0);
});

scenario("V2 护照、双轨地图、篇章短语、巩固课与阅读库互通", async page => {
  await page.route("https://**/*", r => r.abort());
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/#/", { waitUntil: "domcontentloaded" });
  await page.locator(".passport .media-estimate .row").first().waitFor();
  assert.equal(await page.locator(".map-row").count(), 9);
  await page.locator(".passport a").first().click();
  await page.locator(".exam-panel").first().waitFor();
  assert.equal(await page.locator(".exam-panel").count(), 5);
  await page.getByText("旅居能力线", { exact: true }).click();
  await page.locator(".phase-head").first().waitFor();
  assert.equal(await page.locator(".phase-head").count(), 9);
  await page.evaluate(() => { location.hash = "#/units/c03"; });
  await page.getByText("本篇随身短语包 · 挑选与点单", { exact: true }).click();
  await page.locator(".phrase-row").first().waitFor();
  assert.equal(await page.locator(".phrase-cat-block").count(), 3);
  await page.locator('.unit-card[href="#/unit/u022"]').click();
  await page.locator(".task-box").waitFor();
  assert.match(await page.locator(".task-box").innerText(), /午餐/);
  await page.locator(".phrase-pack summary").click();
  await page.locator(".phrase-row").first().waitFor();
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 320);
  await page.evaluate(() => { location.hash = "#/unit/u184"; });
  await page.locator('.grammar-box a[href="#/unit/u183"]').waitFor();
  await page.evaluate(() => { location.hash = "#/units/c14"; });
  await page.locator('a[href="#/reading/c14"]').click();
  await page.locator(".rd-card").first().waitFor();
  assert.equal(await page.locator(".rd-card").count(), 26);
});

scenario("旧版同号记录不套用，已学词推算进度，补卡不覆盖原 FSRS 调度", async page => {
  const result = await page.evaluate(async () => {
    const s = await import("/assets/srs.js");
    const index = await (await fetch("/data/index.json")).json();
    const { wordIds } = index[22];
    await s.ensureUnitCards("u040", wordIds);
    for (const row of await s.allCards()) await s.rate(row, s.Rating.Good);
    const { cards } = JSON.parse(await s.exportProgress());
    await s.clearProgress();
    const at = new Date().toISOString();
    const old = [
      { id: "u000", doneAt: at }, { id: "u022", doneAt: at }, { id: "v2:u022", doneAt: at },
      { id: "progress:v2:u022", unitId: "u022", best: 95, lastScore: 95, passed: true, attempts: 1, at },
      { id: "task:v2:u022", unitId: "u022", taskDone: true, at },
      { id: "progress:u022", unitId: "u022", best: 90, lastScore: 90, passed: true, attempts: 1, at },
      { id: "task:u022", unitId: "u022", taskDone: true, at },
    ];
    await s.importProgress(JSON.stringify({ version: 1, units: old, cards: cards.slice(1) }));
    const partial = await s.courseSummary();
    await s.importProgress(JSON.stringify({ version: 1, units: [], cards: [cards[0]] }));
    const inferred = await s.progressForUnit("u022");
    await s.clearProgress();
    await s.importProgress(JSON.stringify({ version: 1, units: old, cards: cards.slice(1) }));
    const { added } = await s.ensureUnitCards("u022", wordIds);
    const saved = JSON.parse(await s.exportProgress());
    const cardsKept = cards.slice(1).every(row =>
      JSON.stringify(row) === JSON.stringify(saved.cards.find(c => c.id === row.id)));
    return [partial.done.has("u000"), partial.prog.get("u022"), inferred, added, cardsKept,
      old.every(row => saved.units.some(r => r.id === row.id)), (await s.progressForUnit("u022")).done];
  });
  assert.deepEqual(result, [true, { known: 19, inferred: false, done: false },
    { known: 20, inferred: true, done: true }, 1, true, true, true]);
});

scenario("接话时可以只看中文提示，逐句揭晓，换角色后重新遮住", async page => {
  await page.route("https://**/*", r => r.abort());
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/#/unit/u011", { waitUntil: "domcontentloaded" });
  const box = page.locator(".role-dialogue");
  await box.getByText("我来接话").click();
  assert.equal(await box.locator(".your-turn .jp:visible, .zh:visible").count(), 0);
  await box.getByRole("button", { name: "显示中文", exact: true }).click();
  assert.equal(await box.locator(".your-turn .zh:visible").count(), 2);
  assert.equal(await box.locator(".jp:visible").count(), 2);
  await box.locator(".turn-reveal:visible").first().click();
  assert.equal(await box.locator(".jp:visible").count(), 3);
  await box.getByText("扮演澪").click();
  assert.equal(await box.locator(".your-turn.a").count(), 2);
  await box.getByText("看原文").click();
  assert.equal(await box.locator(".jp:visible").count(), 4);
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 320);
});

for (const id of ["c01", "c02", "c03", "c04", "c05", "c06", "c07", "c08", "c09"]) {
  scenario(id + " 通关后次日换故事，失利保留印章、回看错题且不打卡", async page => {
    await page.route("https://**/*", r => r.abort());
    await page.setViewportSize({ width: 360, height: 780 });
    await page.clock.setFixedTime(new Date("2026-01-10T12:00:00Z"));
    await page.goto("/#/challenge/" + id, { waitUntil: "domcontentloaded" });
    const c = await page.evaluate(async id =>
      (await (await fetch("/data/challenges.json")).json()).find(c => c.chapterId === id), id);
    const click = text => page.getByText(text, { exact: true }).click({ timeout: 4000 });
    await click("开始验收");
    for (const [round, data] of [c, c.alternate].entries()) {
      if (round) {
        await page.clock.setFixedTime(new Date("2026-01-11T12:00:00Z"));
        await click("换个故事再挑战");
      }
      for (const d of data.drills) {
        await page.locator(".mission-clue .kicker").filter({ hasText: d.place }).waitFor({ timeout: 4000 });
        assert.equal(await page.evaluate(() => document.body.scrollWidth), 360);
        if (d.options) {
          const miss = round && !(id === "c07" && d === data.drills[0]);
          const choice = miss ? d.options.find(o => o !== d.answer) : d.answer;
          await page.locator(".opts").getByText(choice, { exact: true }).click({ timeout: 4000 });
        } else if (d.type === "order") {
          let rest = d.answer;
          while (rest) {
            const word = d.words.find(w => rest.startsWith(w));
            assert.ok(word);
            await page.locator(".word-chip-bank").getByText(word, { exact: true }).first().click();
            rest = rest.slice(word.length);
          }
          await click("检查");
        } else {
          await page.locator("textarea").fill(d.ja);
          await click("看答案");
          await click(round && id === "c07" ? "✗ 没写对" : "✓ 我写对了");
        }
        await click("下一题 →");
      }
      if (!round) await page.locator(".goshuin-win").waitFor({ timeout: 4000 });
    }
    await page.getByText(/本次 25%.*保留/).first().waitFor({ timeout: 4000 });
    assert.equal(await page.locator(".goshuin-win").count(), 0);
    const missed = c.alternate.drills.slice(id === "c07" ? 1 : 0, 6)
      .flatMap(d => d.related ? [d, d.related] : [d]).map(d => "#/unit/" + d.unitId);
    if (id === "c07") missed.push("#/unit/u090", "#/unit/u089");
    assert.deepEqual(await page.locator(".mission-review a").evaluateAll(links => links.map(a => a.hash)), missed);
    const state = await page.evaluate(async id => {
      const { passed, best, lastScore } = await (await import("/assets/domain/progress.js")).challengeForChapter(id);
      const { today, total } = await (await import("/assets/domain/checkin.js")).checkinState();
      return { passed, best, lastScore, today, total };
    }, id);
    assert.deepEqual(state, { passed: true, best: 100, lastScore: 25, today: false, total: 1 });
  });
}

scenario("澪的回信可重选、重听和备份，路线独立且不代替完成课程或打卡", async page => {
  await page.route("https://**/*", r => r.abort());
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/#/unit/u000", { waitUntil: "domcontentloaded" });
  const story = page.locator(".mio");
  const visit = async id => {
    await page.evaluate(id => { location.hash = "#/unit/" + id; }, id);
    await page.waitForFunction(id => document.title.startsWith(id) && document.querySelector(".mio"), id);
  };
  const reply = async i => {
    await story.locator(".mio-option").nth(i).click();
    await story.locator(".mio-reaction").waitFor();
  };
  await reply(1);
  await visit("u001");
  assert.match(await story.locator(".mio-voice").innerText(), /トイレ/);
  assert.equal(await story.locator(".mio-zh:visible").count(), 0);
  await story.getByText("看译文").click();
  assert.equal(await story.locator(".mio-zh:visible").count(), 3);
  await story.locator(".mio-option").nth(1).click();
  assert.match(await story.locator(".mio-feedback").innerText(), /直走/);
  assert.match(await story.locator(".mio-book").innerText(), /1 \/ 21/);
  await reply(0);
  await page.reload({ waitUntil: "domcontentloaded" });
  await story.locator(".mio-sent").waitFor();
  assert.equal(await story.locator(".mio-zh:visible").count(), 0);
  await story.locator(".mio-book").click();
  assert.equal(await page.locator("dialog article").count(), 2);
  await page.keyboard.press("Escape");
  await story.locator(".mio-origin").click();
  await story.getByText("重选").click();
  await reply(0);
  await visit("u001");
  assert.match(await story.locator(".mio-voice").innerText(), /バス/);
  assert.equal(await story.locator(".mio-option").count(), 2);
  await reply(1);
  const backup = await page.evaluate(async () => {
    const s = await import("/assets/storage/backup.js");
    const text = await s.exportProgress();
    await s.clearProgress();
    await s.importProgress(text);
    return JSON.parse(await s.exportProgress());
  });
  assert.deepEqual(backup.cards, []);
  assert.equal(backup.units.length, 1);
  assert.deepEqual(backup.units[0].notes, { u000: 0, "u001-b": 0, u001: 1 });
  await visit("u000");
  await story.getByText("重选").click();
  await reply(1);
  await visit("u001");
  assert.match(await story.locator(".mio-sent").innerText(), /まっすぐ/);
  await visit("u019");
  await reply(1);
  await visit("u020");
  assert.match(await story.innerText(), /取到了书/);
  await reply(0);
  assert.match(await story.locator(".mio-ending").innerText(), /トイレ/);
  await page.goto("/#/unit/u021");
  await page.waitForFunction(() => document.title.startsWith("u021"));
  assert.equal(await story.count(), 0);
});

scenario("北海道之约五站连走，取票、出口、点餐和旅行票跨课保存且不代替完课", async page => {
  await page.route("https://**/*", r => r.abort());
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 780 });
  page.setDefaultTimeout(4000);
  const area = page.locator(".north-scene .rail-area");
  const pair = i => area.locator(".rail-pair button").nth(i).click();
  const say = i => area.locator(".shop-answer").nth(i).click();
  const press = name => area.getByRole("button", { name, exact: true }).click();
  const error = async re => assert.match(await page.locator(".north-scene .shop-status").innerText(), re);
  const width = async () => assert.equal(await page.evaluate(() => document.body.scrollWidth), 320);
  const saved = async re => {
    await area.locator(".rail-record").waitFor();
    assert.match(await area.locator(".rail-record").innerText(), re);
    await width();
  };
  const next = async n => {
    const from = n === 58 ? ".north-hops" : ".north-scene";
    await page.locator(from + ' a[href="#/unit/u0' + n + '"]').click();
    await page.waitForFunction(n => document.title.startsWith("u0" + n) && document.querySelector(".north-scene"), n);
    assert.equal(await page.locator(".dialogue").first().locator(".zh:visible").count(), 0);
    assert.equal(await page.locator(".task-model").count(), 1);
    await width();
  };
  await page.evaluate(async () => {
    const { saveTown } = await import("/assets/storage/aoba.js");
    await saveTown({ id: "u057", choice: "saki" }, { curtains: "coral" });
  });
  await page.goto("/#/units/c06", { waitUntil: "domcontentloaded" });
  await page.locator('.chapter a[href="#/aoba/north"]').click();
  await page.locator(".north-hops").waitFor();
  assert.equal(await page.locator(".north-hops a").count(), 5);
  await width();
  await next(58);
  assert.match(await area.innerText(), /咲带着/);
  await pair(1); await pair(1); await error(/どこへ/); await pair(0); await say(1); await say(0);
  await saved(/小樽/);
  await next(59);
  assert.match(await area.innerText(), /小樽/);
  await say(0); await pair(1); await say(0); await error(/站员问我/); await say(1);
  await area.locator(".north-signs button").first().click(); await error(/ひがしぐち/);
  await area.locator(".north-signs button").last().click(); await saved(/东口/);
  await next(60);
  await say(1); await pair(1); await say(0); await pair(0); await error(/地图/); await pair(1); await say(1);
  await saved(/蓝色/);
  await next(61);
  assert.match(await area.innerText(), /小樽站 · 东口/);
  await pair(1); await say(1);
  assert.equal(await area.locator(".north-fold.sealed").count(), 2);
  assert.equal(await area.locator(".north-stub").count(), 0);
  await pair(0); await error(/没有票/); await width(); await pair(1);
  await say(0); await error(/东口/); await say(1); await pair(1); await say(0); await saved(/肉料理/);
  await next(62);
  assert.match(await area.innerText(), /肉料理/);
  await pair(0); await say(0); await press("左"); await error(/お湯/); await press("右");
  assert.equal(await area.locator(".north-table .food-art").count(), 2);
  await say(1); await saved(/热茶/);
  await press("再练一次"); await pair(1); await say(1); await press("左"); await say(0); await saved(/凉水/);
  await area.locator('a[href="#/aoba/home"]').click();
  const hub = page.locator(".aoba-hub");
  await hub.locator(".north-ticket").waitFor();
  assert.equal(await hub.locator(".outing-card").count(), 1);
  assert.equal(await hub.locator(".aoba-collection details").count(), 6);
  await width();
  const data = await page.evaluate(async () => {
    const backup = await import("/assets/storage/backup.js");
    const raw = await backup.exportProgress();
    await backup.clearProgress();
    await backup.importProgress(raw);
    const invalid = JSON.parse(raw);
    invalid.units[0].visits.u059 = "otaru";
    let rejected = false;
    try { await backup.importProgress(JSON.stringify(invalid)); } catch { rejected = true; }
    return { rejected, ...JSON.parse(await backup.exportProgress()) };
  });
  assert.equal(data.rejected, true);
  assert.deepEqual(data.cards, []);
  assert.equal(data.units.length, 1);
  assert.deepEqual(data.units[0].visits, { u057: "saki", u058: "otaru", u059: "east", u060: "blue", u061: "meat", u062: "water" });
  assert.deepEqual(data.units[0].room, { curtains: "coral" });
  await hub.locator(".north-return").click();
  await page.locator(".north-hops").waitFor();
  assert.equal(await page.locator(".north-hops a.visited").count(), 5);
  assert.match(await hub.locator(".north-ticket").innerText(), /小樽[\s\S]*东口[\s\S]*蓝色[\s\S]*肉料理[\s\S]*凉水/);
  assert.equal(await page.locator('.aoba-nav a[href="#/units/c06"]').count(), 1);
  await width();
});

scenario("临时改道十一站按班次改时刻，跳课重练保留旧选择，手记与挑战分开保存", async page => {
  await page.route("https://**/*", r => r.abort());
  await page.setViewportSize({ width: 320, height: 760 });
  page.setDefaultTimeout(4000);
  const area = page.locator(".north-scene .rail-area");
  const pair = i => area.locator(".rail-pair button").nth(i).click();
  const say = i => area.locator(".shop-answer").nth(i).click();
  const wrong = async (i, reason) => {
    await say(i);
    assert.match(await page.locator(".north-scene .shop-status").innerText(), reason);
  };
  const width = async () => assert.equal(await page.evaluate(() => document.body.scrollWidth), 320);
  const art = page.locator(".north-scene .detour-art");
  const drawings = new Map();
  const visit = async n => {
    await page.evaluate(n => { location.hash = "#/unit/u0" + n; }, n);
    await page.waitForFunction(n => document.title.startsWith("u0" + n) && document.querySelector(".north-scene"), n);
    assert.ok(await art.getAttribute("aria-label"));
    assert.equal(await art.locator("svg").getAttribute("viewBox"), "0 0 480 180");
    drawings.set(n, await art.innerHTML());
    await width();
  };
  const saved = async label => {
    await area.locator(".rail-record").waitFor();
    assert.match(await area.locator(".rail-record").innerText(), label);
    await width();
  };
  await page.goto("/#/units/c06", { waitUntil: "domcontentloaded" });
  await page.locator('.chapter a[href="#/aoba/detour"]').click();
  await page.locator(".detour-book").waitFor();
  assert.equal(await page.locator(".detour-row a").count(), 11);
  await visit(71);
  assert.match(await area.innerText(), /8:00 → 7:50/);
  assert.match(await art.textContent(), /7:50/);
  await visit(63);
  await pair(0); await wrong(1, /静か/); await say(0); await say(1); await saved(/庭院房/);
  await area.getByText("再练一次").click();
  await pair(1); await say(1);
  await visit(64);
  assert.match(await area.innerText(), /庭院房/);
  await pair(1); await say(1); await say(0); await saved(/湖边/);
  await visit(65);
  await pair(0); await say(1); await say(0); await saved(/沙拉/);
  await visit(66);
  await pair(0); await say(0); await say(1); await saved(/港口/);
  await visit(67);
  assert.match(await area.innerText(), /港口路线/);
  await pair(1); await say(0); await say(1); await saved(/很疼/);
  await visit(68);
  await say(0); await pair(1); await say(1); await pair(1); await saved(/九点班车/);
  await visit(69);
  await say(1); await pair(1); await say(0); await pair(0); await saved(/确认出诊/);
  await visit(70);
  await wrong(0, /何時/); await say(1); await pair(0); await say(1); await say(0); await saved(/一楼右边/);
  await visit(71);
  assert.match(await area.innerText(), /9:00 → 8:50/);
  assert.match(await art.textContent(), /8:50/);
  await pair(1); await say(0); await wrong(0, /发车时刻/); await say(1); await saved(/五分钟/);
  await visit(72);
  await say(0); await pair(0); await say(1); await saved(/食堂/);
  await visit(73);
  assert.equal(new Set(drawings.values()).size, 11);
  await pair(1); await say(1); await say(0); await say(1); await say(0); await saved(/东口送行/);
  await area.getByText("再练一次").click();
  await pair(0); await say(1); await say(0); await say(0); await say(1); await saved(/北口送行/);
  const data = await page.evaluate(async () => {
    const backup = await import("/assets/storage/backup.js");
    const raw = await backup.exportProgress();
    await backup.clearProgress();
    await backup.importProgress(raw);
    return JSON.parse(await backup.exportProgress());
  });
  assert.deepEqual(data.cards, []);
  assert.equal(data.units.length, 1);
  assert.deepEqual(data.units[0].visits, { u063: "garden", u064: "lake", u065: "salad", u066: "port",
    u067: "pain", u068: "nine", u069: "doctor", u070: "first", u071: "five", u072: "food", u073: "north" });
  await area.locator(".north-return").click();
  await page.locator(".aoba-hub .detour-book").waitFor();
  assert.equal(await page.locator(".detour-row a.visited").count(), 11);
  await width();
  await page.locator('.aoba-banner a[href="#/challenge/c06"]').click();
  await page.getByText("北海道的临时改道", { exact: true }).waitFor();
});

for (const branch of [0, 1]) {
  scenario("摄影展 17 幅独立插画，听辨、应答、重练和公寓收藏 · 路线 " + (branch + 1), async page => {
    await page.route("https://**/*", r => r.abort());
    await page.emulateMedia({ colorScheme: branch ? "dark" : "light", reducedMotion: "reduce" });
    await page.setViewportSize({ width: 320, height: 760 });
    page.setDefaultTimeout(4000);
    const width = async () => assert.equal(await page.evaluate(() => document.body.scrollWidth), 320);
    await page.goto("/#/units/c07", { waitUntil: "domcontentloaded" });
    await page.locator('.chapter a[href="#/aoba/exhibit"]').click();
    const cards = page.locator(".exhibit-grid a");
    await cards.first().waitFor();
    assert.equal(await cards.count(), 17);
    const drawings = await cards.locator("svg").evaluateAll(nodes => nodes.map(el => el.innerHTML));
    assert.equal(new Set(drawings).size, 17);
    await width();
    const stops = await page.evaluate(async () => (await import("/assets/domain/exhibit.js")).exhibit);
    const scene = page.locator(".exhibit-scene");
    const area = scene.locator(".rail-area");
    const press = (selector, n) => area.locator(selector).nth(n).evaluate(btn => btn.click());
    const pair = n => press(".rail-pair button", n);
    const say = n => press(".shop-answer", n);
    await cards.first().click();
    for (const [i, [id, stop]] of Object.entries(stops).entries()) {
      await scene.filter({ hasText: stop.place }).waitFor();
      assert.ok(await scene.locator(".exhibit-art").getAttribute("aria-label"));
      assert.equal(await scene.locator("svg").first().getAttribute("viewBox"), "0 0 480 180");
      if (id === "u084") {
        assert.match(await area.innerText(), branch ? /河岸的树/ : /桥的倒影/);
        if (branch) assert.notEqual(await scene.locator(".exhibit-art svg").innerHTML(), drawings[i]);
      }
      await width();
      await pair(1 - stop.correct);
      assert.equal(await scene.locator(".shop-status").innerText(), stop.hint);
      await pair(stop.correct);
      await pair(branch);
      await say(1 - (i + branch) % 2);
      assert.equal(await scene.locator(".shop-status").innerText(), stop.why);
      await width();
      await say((i + branch) % 2);
      await area.locator(".rail-record").waitFor();
      assert.ok((await area.innerText()).includes(Object.values(stop.choices)[branch][0]));
      if (i < 16) await area.locator("a.btn").evaluate(a => a.click());
    }
    assert.equal(await area.locator("a.btn").getAttribute("href"), "#/challenge/c07");
    await page.reload({ waitUntil: "domcontentloaded" });
    await area.getByText("再练一次").click();
    await pair(stops.u090.correct);
    await pair(1 - branch);
    await say(1 - branch);
    await area.locator(".rail-record").waitFor();
    await scene.locator('a[href="#/aoba/home"]').click();
    await page.locator(".summer-print .exhibit-art").waitFor();
    assert.equal(await page.locator(".aoba-collection details").count(), 17);
    await width();
    await page.locator('.aoba-nav a[href="#/aoba/exhibit"]').click();
    await cards.first().waitFor();
    assert.equal(await cards.locator(".visited").count(), 17);
    await page.locator('.aoba-banner a[href="#/challenge/c07"]').click();
    await page.getByText("把北海道带回青叶町", { exact: true }).waitFor();
    assert.equal(await page.evaluate(async () => (await (await import("/assets/domain/checkin.js")).checkinState()).total), 0);
  });
}

for (const branch of [0, 1]) {
  scenario("木之叶茶屋收音、切换来信与追问便签 · 路线 " + (branch + 1), async page => {
    await page.route("https://**/*", r => r.abort());
    await page.setViewportSize({ width: 320, height: 780 });
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: branch ? "dark" : "light" });
    page.setDefaultTimeout(5000);
    const { tea, letters } = await import("../site/assets/domain/tea.js");
    const expected = {};
    const area = page.locator(".radio-scene .rail-area");
    const press = (s, i) => area.locator(s).nth(i).evaluate(b => b.click());
    const width = async id => assert.equal(await page.evaluate(() => document.body.scrollWidth), 320, id);
    if (branch) {
      await page.goto("/#/unit/u121");
      await area.locator('[aria-pressed="true"]').waitFor();
      assert.equal(await area.locator('[aria-pressed="true"]').innerText(), "窗边的信");
      await press("[aria-pressed]", 1);
      assert.ok((await area.innerText()).includes(letters.loud.prompt));
    }
    await page.goto("/#/units/c09");
    await page.locator('.chapter a[href="#/aoba/tea"]').click();
    const cards = page.locator(".exhibit-grid a");
    await cards.first().waitFor();
    assert.equal(await cards.count(), 23);
    assert.equal(new Set(await cards.locator("svg").evaluateAll(ns => ns.map(n => n.innerHTML))).size, 23);
    await width("茶屋目录");
    await cards.first().click();
    for (const [i, [id, stop]] of Object.entries(tea).entries()) {
      await page.locator(".radio-scene h3").filter({ hasText: stop.place }).waitFor();
      assert.equal(await page.locator(".role-dialogue .dline").count(), 6);
      const question = id === "u121" ? letters[expected.u117] : stop;
      if (id === "u121") {
        assert.equal(await area.locator('[aria-pressed="true"]').innerText(), branch ? "门边的信" : "窗边的信");
        await press("[aria-pressed]", 1 - branch);
        assert.ok(!(await area.innerText()).includes(question.prompt));
        await press("[aria-pressed]", branch);
      }
      if (id === "u114") {
        for (const label of ["最初", "十分钟后"]) {
          await area.locator(".tea-sounds button").filter({ hasText: label }).click();
          await area.locator(".tea-sounds [role=status]").filter({ hasText: "正在播放 · " + label }).waitFor();
        }
      }
      await area.locator(".rail-audio").last().locator("summary").first().click();
      assert.ok((await area.innerText()).includes(question.prompt));
      if (id === "u125") assert.match(await area.innerText(), branch ? /在群里问了/ : /私下问了/);
      if (id === "u128") assert.match(await area.innerText(), branch ? /群友说/ : /你要核实/);
      await width(id);
      await press(".rail-pair:last-child button", 1 - question.correct);
      assert.equal(await page.locator(".radio-scene .shop-status").innerText(), question.hint);
      await press(".rail-pair:last-child button", question.correct);
      if (id === "u128") {
        await press(".tea-sequence button", 0);
        assert.match(await page.locator(".radio-scene .shop-status").innerText(), /播放键/);
        for (const n of [1, 2, 0]) await press(".tea-sequence button", n);
        await press("button", 0);
        assert.match(await page.locator(".radio-scene .shop-status").innerText(), /转述/);
        await press("button", 1);
      }
      if (id === "u122") {
        await press(".tea-labels button", 0);
        assert.match(await page.locator(".radio-scene .shop-status").innerText(), /推断/);
        for (const n of [2, 0, 1]) await press(".tea-labels button", n);
      }
      await press(".rail-pair button", branch);
      await press(".shop-answer", (i + branch) % 2);
      await area.locator(".rail-record").waitFor();
      expected[id] = Object.keys(stop.choices)[branch];
      assert.ok((await area.innerText()).includes(stop.choices[expected[id]][0]));
      await width(id);
      await area.locator("a.btn").click();
    }
    const player = page.locator(".summer-print .tea-finale");
    await player.waitFor();
    assert.equal(await player.locator("details").count(), 6);
    assert.match(await player.textContent(), branch ? /坐在门边/ : /窗边的客人/);
    if (!branch) {
      await player.locator(".tea-sounds button").click();
      await player.locator("[role=status]").filter({ hasText: "正在播放" }).waitFor();
    } else assert.match(await player.locator(".tea-clip").innerText(), /いらっしゃいませ/);
    await page.locator(".tea-question").waitFor();
    assert.ok((await page.locator(".tea-question").innerText()).includes(tea.u124.choices[expected.u124][0]));
    await width("采访便签");
    const data = await page.evaluate(async () => {
      const backup = await import("/assets/storage/backup.js");
      const raw = await backup.exportProgress();
      await backup.clearProgress();
      await backup.importProgress(raw);
      return JSON.parse(await backup.exportProgress());
    });
    assert.deepEqual(data.cards, []);
    assert.deepEqual(data.units[0].visits, expected);
    assert.deepEqual(data.units[0].finale, { listener: expected.u117, clip: expected.u132, detail: expected.u131 });
    await page.reload();
    await player.waitFor();
    await page.locator(".tea-question a").click();
    await area.getByText("再练一次").click();
    await press(".rail-pair:last-child button", tea.u124.correct);
    await press(".rail-pair button", 1 - branch);
    await page.reload();
    await area.locator(".rail-record").waitFor();
    assert.ok((await area.innerText()).includes(tea.u124.choices[expected.u124][0]));
  });
}

scenario("茶屋终幕跳课、换素材、保留旧版，重录后与第一期一起回放", async page => {
  await page.route("https://**/*", r => r.abort());
  await page.setViewportSize({ width: 375, height: 812 });
  page.setDefaultTimeout(5000);
  await page.goto("/#/unit/u135");
  const area = page.locator(".radio-scene .rail-area");
  async function finish() {
    await area.locator(".rail-pair:last-child button").first().click();
    await area.locator(".rail-pair button").first().click();
    await area.locator(".shop-answer").first().click();
    await area.locator(".tea-finale").waitFor();
  }
  await finish();
  assert.match(await area.innerText(), /示范片尾/);
  assert.equal(await area.locator('a[href="#/challenge/c09"]').count(), 1);
  assert.equal(await area.locator('a[href="#/unit/u136"]').count(), 1);
  await page.evaluate(async () => {
    const { saveTown } = await import("/assets/storage/aoba.js");
    for (const [id, choice] of [["u112", "story"], ["u117", "loud"], ["u132", "door"]]) await saveTown({ id, choice });
  });
  await page.goto("/#/aoba/home");
  assert.match(await page.locator(".tea-clip").innerText(), /示范片尾/);
  await page.locator('a[href="#/unit/u135"]').first().click();
  await area.getByText("再练一次").click();
  await finish();
  await area.locator("a.btn").click();
  await page.locator(".summer-print .tea-finale").waitFor();
  assert.equal(await page.locator(".summer-print .radio-episode").count(), 2);
  assert.match(await page.locator(".tea-clip").innerText(), /三秒门响/);
  assert.match(await page.locator(".tea-finale").textContent(), /坐在门边/);
});

scenario("青叶町电台跳课只用旁白，第三张采访卡与授权回复在重录后生效", async page => {
  await page.route("https://**/*", r => r.abort());
  await page.setViewportSize({ width: 375, height: 780 });
  page.setDefaultTimeout(5000);
  const { radio } = await import("../site/assets/domain/radio.js");
  const area = page.locator(".radio-scene .rail-area");
  const player = page.locator(".radio-episode");
  async function record(id, choice) {
    await page.goto("/#/unit/" + id, { waitUntil: "domcontentloaded" });
    const stop = radio[id];
    await page.locator(".radio-scene h3").filter({ hasText: stop.place }).waitFor();
    if (await area.locator(".rail-record").count()) await area.getByText("再练一次").click();
    await area.locator(".rail-pair:last-child button").nth(stop.correct).click();
    await area.getByText(stop.choices[choice][0], { exact: true }).click();
    const correct = stop.choices[choice][1].replace(/\{([^|]+)\|[^}]+\}/g, "$1");
    const buttons = area.locator(".shop-answer");
    const labels = await buttons.evaluateAll(items => items.map(b => {
      const copy = b.cloneNode(true);
      copy.querySelectorAll("rt").forEach(rt => rt.remove());
      return copy.textContent;
    }));
    assert.ok(labels.includes(correct), id);
    await buttons.nth(labels.indexOf(correct)).click();
    await area.locator(".rail-record").waitFor();
  }
  await record("u112", "story");
  assert.equal(await player.getByText("我的旁白").count(), 3);
  const original = await player.innerText();
  await record("u108", "signal");
  await record("u105", "wait");
  await page.goto("/#/aoba/home");
  assert.equal(await player.innerText(), original);
  await record("u112", "dance");
  assert.match(await player.innerText(), /已获同意/);
  assert.match(await player.textContent(), /说好一举手/);
  assert.equal(await area.locator('a[href="#/challenge/c08"]').count(), 1);
});

for (const branch of [0, 1]) {
  scenario("青叶町电台从合影到第一期开播，听辨、改选与手账恢复 · 路线 " + (branch + 1), async page => {
    await page.route("https://**/*", r => r.abort());
    await page.emulateMedia({ colorScheme: branch ? "dark" : "light", reducedMotion: "reduce" });
    await page.setViewportSize({ width: 320, height: 760 });
    page.setDefaultTimeout(5000);
    if (branch) await page.evaluate(async () => {
      const { saveTown } = await import("/assets/storage/aoba.js");
      await saveTown({ id: "u090", choice: "smile" }, { rug: "clay" });
    });
    await page.goto("/#/units/c08", { waitUntil: "domcontentloaded" });
    await page.locator('.chapter a[href="#/aoba/radio"]').click();
    const cards = page.locator(".exhibit-grid a");
    await cards.first().waitFor();
    assert.equal(await cards.count(), 22);
    assert.equal(new Set(await cards.locator("svg").evaluateAll(ns => ns.map(n => n.innerHTML))).size, 22);
    const { radio, photos } = await import("../site/assets/domain/radio.js");
    const scene = page.locator(".radio-scene");
    const area = scene.locator(".rail-area");
    const width = async () => assert.equal(await page.evaluate(() => document.body.scrollWidth), 320);
    const press = (selector, n) => area.locator(selector).nth(n).evaluate(b => b.click());
    const choose = n => press(".rail-pair:last-child button", n);
    const expected = branch ? { u090: "smile" } : {};
    await cards.first().click();
    for (const [i, [id, stop]] of Object.entries(radio).entries()) {
      await scene.locator("h3").filter({ hasText: stop.place }).waitFor();
      await width();
      assert.equal(await page.locator(".role-dialogue .dline").count(), 6, id);
      const key = Object.keys(stop.choices)[branch];
      expected[id] = key;
      const question = i ? stop : photos[key];
      if (!i) {
        assert.match(await area.innerText(), branch ? /第 090 课的合影/ : /样例合影/);
        assert.equal(await area.locator('[aria-pressed="true"]').innerText(), stop.choices[key][0]);
      }
      await area.locator(".rail-audio summary").first().click();
      assert.ok(await area.locator(".rail-audio ruby").count());
      await choose(1 - question.correct);
      assert.equal(await scene.locator(".shop-status").innerText(), question.hint);
      await choose(question.correct);
      if (i === 0) {
        for (const n of [0, 1, 3, 0, 2]) await press(".radio-chips button", n);
        await area.getByText("记下这句话").click();
      } else {
        await press(".rail-pair button", branch);
        const target = (i + branch) % 2;
        await press(".shop-answer", 1 - target);
        assert.equal(await scene.locator(".shop-status").innerText(), stop.why);
        await press(".shop-answer", target);
      }
      await area.locator(".rail-record").waitFor();
      assert.ok((await area.innerText()).includes(stop.choices[key][0]));
      assert.equal(await area.locator(".rail-cue .shop-voice").count(), 1);
      await width();
      if (i < 21) await area.locator("a.btn").click();
    }
    await area.getByText("再练一次").click();
    await choose(radio.u112.correct);
    await press(".rail-pair button", 1 - branch);
    await page.reload({ waitUntil: "domcontentloaded" });
    await area.locator(".rail-record").waitFor();
    assert.ok((await area.innerText()).includes(radio.u112.choices[expected.u112][0]));
    await area.locator("a.btn").click();
    await page.locator(".radio-letter").waitFor();
    assert.equal(await page.locator(".radio-episode .shop-voice").count(), 3);
    assert.equal(await page.locator(".radio-letter .shop-voice").count(), 2);
    await width();
    const data = await page.evaluate(async () => {
      const backup = await import("/assets/storage/backup.js");
      const raw = await backup.exportProgress();
      await backup.clearProgress();
      await backup.importProgress(raw);
      return JSON.parse(await backup.exportProgress());
    });
    assert.deepEqual(data.cards, []);
    assert.equal(data.units.length, 1);
    assert.deepEqual(data.units[0].visits, expected);
    assert.deepEqual(data.units[0].episode, { source: expected.u105, topic: expected.u108 });
    assert.deepEqual(data.units[0].room, branch ? { rug: "clay" } : {});
    await page.locator('.aoba-nav a[href="#/aoba/radio"]').click();
    await cards.first().waitFor();
    assert.equal(await cards.locator(".visited").count(), 22);
    await cards.first().click();
    await area.getByText("再练一次").click();
    await press(".rail-pair:first-child button", 1 - branch);
    assert.equal(await area.locator('[aria-pressed="true"]').innerText(), radio.u091.choices[branch ? "window" : "smile"][0]);
    assert.deepEqual(await page.evaluate(async () => (await (await import("/assets/storage/aoba.js")).readTown()).visits), expected);
  });
}

scenario("夏日远足沿河到湖，拍照换景、寄信翻面与「縁」挑战分开保存", async page => {
  await page.route("https://**/*", r => r.abort());
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 780 });
  page.setDefaultTimeout(4000);
  const area = page.locator(".outing-scene .rail-area");
  const pair = i => area.locator(".rail-pair button").nth(i).click();
  const say = i => area.locator(".shop-answer").nth(i).click();
  const tap = label => area.getByRole("button", { name: label, exact: true }).click();
  const error = async re => assert.match(await page.locator(".outing-scene .shop-status").innerText(), re);
  const width = async () => assert.equal(await page.evaluate(() => document.body.scrollWidth), 320);
  const saved = async re => {
    await area.locator(".rail-record").waitFor();
    assert.match(await area.locator(".rail-record").innerText(), re);
    await width();
  };
  const next = async n => {
    await page.locator((n === 54 ? ".outing-map" : ".outing-scene") + ' a[href="#/unit/u0' + n + '"]').click();
    await page.waitForFunction(n => document.title.startsWith("u0" + n) && document.querySelector(".outing-scene"), n);
    assert.equal(await page.locator(".dialogue").first().locator(".zh:visible").count(), 0);
    assert.equal(await page.locator(".task-model").count(), 1);
    await width();
  };
  await page.evaluate(async () => {
    const { saveTown } = await import("/assets/storage/aoba.js");
    await saveTown({ id: "u050", choice: "coffee" }, { desk: "right" });
    await saveTown({ id: "u053", choice: "duet" });
  });
  await page.goto("/#/units/c05", { waitUntil: "domcontentloaded" });
  await page.locator('.chapter a[href="#/aoba/outing"]').click();
  await page.locator(".outing-map").waitFor();
  assert.equal(await page.locator(".outing-map .aoba-pin").count(), 4);
  await width();
  await next(54);
  assert.match(await area.innerText(), /合奏/);
  await pair(1); await say(1); await say(0);
  await pair(0); await error(/止まれ/); await pair(1); await say(0);
  await saved(/电车票/);
  await next(55);
  assert.match(await area.innerText(), /电车票/);
  await pair(0); await say(1); await pair(1); await error(/戻りなさい/);
  await pair(0); await pair(1); await say(1);
  await saved(/公园/);
  await next(56);
  assert.match(await area.innerText(), /从公园/);
  await pair(1); await say(0); await pair(0); await say(1);
  const bridge = await area.locator("svg").first().innerHTML();
  await tap("换个角度"); await pair(1); await say(0);
  const mountain = await area.locator("svg").first().innerHTML();
  assert.notEqual(bridge, mountain);
  await tap("按下快门"); await saved(/远山/);
  await next(57);
  assert.match(await area.innerText(), /你拍下的远山/);
  await pair(1); await error(/评价/); await pair(0); await say(1); await say(0);
  await pair(0); await say(0); await tap("换收件人"); await pair(1);
  assert.match(await area.innerText(), /冰咖啡/);
  await say(1);
  await tap("翻到背面听留言");
  assert.match(await area.locator(".outing-back").innerText(), /さきさんへ/);
  await width();
  await tap("贴邮票并寄出");
  await saved(/寄给咲/);
  assert.equal(await area.locator('a[href="#/challenge/c05"]').count(), 1);
  const data = await page.evaluate(async () => {
    const backup = await import("/assets/storage/backup.js");
    const raw = await backup.exportProgress();
    await backup.clearProgress();
    await backup.importProgress(raw);
    return JSON.parse(await backup.exportProgress());
  });
  assert.deepEqual(data.cards, []);
  assert.equal(data.units.length, 1);
  assert.deepEqual(data.units[0].visits, { u050: "coffee", u053: "duet", u054: "train", u055: "park", u056: "mountain", u057: "saki" });
  assert.deepEqual(data.units[0].room, { desk: "right" });
  await area.locator('a[href="#/aoba/home"]').click();
  const card = page.locator(".aoba-hub .outing-card");
  await card.waitFor();
  assert.equal(await card.locator(".aoba-front svg").innerHTML(), mountain);
  await card.getByRole("img", { name: /明信片正面.*远山/ }).waitFor();
  assert.equal(await page.locator(".summer-print").count(), 1);
  await card.locator(".ghost").click();
  assert.match(await card.innerText(), /さきさんへ/);
  await width();
  await page.locator('.aoba-nav a[href="#/aoba/outing"]').click();
  await page.locator(".outing-map").waitFor();
  assert.equal(await page.locator(".outing-map .visited").count(), 4);
  await page.locator('.aoba-banner a[href="#/challenge/c05"]').click();
  await page.getByText("开始验收", { exact: true }).waitFor();
});

scenario("夏夜茶会从河堤到青叶桥，分工、调糖、回电与纪念照跨课保存", async page => {
  await page.route("https://**/*", r => r.abort());
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 780 });
  page.setDefaultTimeout(3500);
  const area = page.locator(".summer-scene .rail-area");
  const pair = n => area.locator(".rail-pair button").nth(n).click();
  const say = n => area.locator(".shop-answer").nth(n).click();
  const press = label => area.getByRole("button", { name: label, exact: true }).click();
  const error = async re => assert.match(await page.locator(".summer-scene .shop-status").innerText(), re);
  const width = async () => assert.equal(await page.evaluate(() => document.body.scrollWidth), 320);
  const saved = async re => {
    await area.locator(".rail-record").waitFor();
    assert.match(await area.locator(".rail-record").innerText(), re);
    await width();
  };
  const next = async n => {
    await page.locator((n === 48 ? ".summer-map" : ".summer-scene") + ' a[href="#/unit/u0' + n + '"]').click();
    await page.waitForFunction(n => document.title.startsWith("u0" + n) && document.querySelector(".summer-scene"), n);
    assert.equal(await page.locator(".dialogue").first().locator(".zh:visible").count(), 0);
    assert.equal(await page.locator(".task-model").count(), 1);
    await width();
  };
  await page.evaluate(async () => {
    const { saveTown } = await import("/assets/storage/aoba.js");
    await saveTown({ id: "u047", choice: "school" }, { curtains: "coral" });
  });
  await page.goto("/#/units/c05", { waitUntil: "domcontentloaded" });
  await page.locator('.chapter a[href="#/aoba/summer"]').click();
  await page.locator(".summer-map").waitFor();
  assert.equal(await page.locator(".summer-map .aoba-pin").count(), 6);
  await width();
  await next(48);
  await say(0); await error(/ずっと/); await say(1); await say(0); await pair(1); await say(1);
  await saved(/取伞/);
  await next(49);
  assert.match(await area.innerText(), /取完伞/);
  await say(0); await pair(1); await say(1); await say(0);
  await saved(/门口的鞋/);
  await next(50);
  await pair(1); await say(0); await say(1);
  await press("请咲试喝"); await error(/加一块/);
  await press("加一块"); await press("加一块"); await press("请咲试喝"); await error(/多余/);
  await press("减一块"); await press("请咲试喝");
  await saved(/冰咖啡/);
  await next(51);
  await pair(0); await pair(0); await error(/しごとちゅう/); await pair(1);
  assert.match(await area.innerText(), /冰咖啡/);
  await pair(1); await say(0); await saved(/明早/);
  await next(52);
  assert.match(await area.innerText(), /早上/);
  await say(0); await error(/筹备组/); await say(1); await pair(1); await say(1); await say(0);
  await saved(/演奏证/);
  await next(53);
  assert.match(await area.innerText(), /弹完/);
  await pair(0); await say(1); await pair(0); await say(1);
  await saved(/合影/);
  await press("再练一次"); await pair(0); await say(1); await pair(1); await say(0);
  await saved(/琴凳/);
  await area.locator('a[href="#/aoba/home"]').click();
  const photo = page.locator(".summer-print");
  await photo.waitFor();
  assert.match(await photo.innerText(), /琴凳[\s\S]*冰咖啡/);
  assert.equal(await page.locator(".aoba-collection details").count(), 7);
  await width();
  const data = await page.evaluate(async () => {
    const backup = await import("/assets/storage/backup.js");
    const raw = await backup.exportProgress();
    await backup.clearProgress();
    await backup.importProgress(raw);
    return JSON.parse(await backup.exportProgress());
  });
  assert.deepEqual(data.cards, []);
  assert.equal(data.units.length, 1);
  assert.deepEqual(data.units[0].room, { curtains: "coral" });
  assert.deepEqual(data.units[0].visits, { u047: "school", u048: "home", u049: "shoes",
    u050: "coffee", u051: "tomorrow", u052: "piano", u053: "duet" });
  await page.locator('.aoba-nav a[href="#/aoba/summer"]').click();
  await page.locator(".summer-map").waitFor();
  assert.equal(await page.locator(".aoba-pin.visited").count(), 6);
  await page.locator('.aoba-nav a[href="#/aoba"]').click();
  await page.locator(".aoba-map:not(.summer-map)").waitFor();
  assert.match(await page.locator(".aoba-banner").innerText(), /1 \/ 6/);
});

scenario("青叶町六站带路、公寓布置与旧旅记可一起备份，场景不替代完成课程", async page => {
  await page.route("https://**/*", r => r.abort());
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 780 });
  page.setDefaultTimeout(3500);
  const scene = page.locator(".aoba-scene");
  const area = scene.locator(".rail-area");
  const pair = i => area.locator(".rail-pair button").nth(i).click();
  const say = i => area.locator(".shop-answer").nth(i).click();
  const err = async pattern => assert.match(await scene.locator(".shop-status").innerText(), pattern);
  const width = async () => assert.equal(await page.evaluate(() => document.body.scrollWidth), 320);
  const wait = async n => {
    await page.waitForFunction(n => document.title.startsWith("u0" + n) && document.querySelector(".aoba-scene"), n);
    assert.equal(await page.locator(".dialogue").first().locator(".zh:visible").count(), 0);
    assert.equal(await page.locator(".task-model").count(), 1);
    await width();
  };
  const saved = async pattern => {
    await area.locator(".rail-record").waitFor();
    assert.match(await area.locator(".rail-record").innerText(), pattern);
    await width();
  };
  const next = async n => {
    await area.locator('a[href="#/unit/u0' + n + '"]').click();
    await wait(n);
  };
  await page.evaluate(async () => {
    const { saveStop } = await import("/assets/storage/rail.js");
    await saveStop("u039", "sister");
    await saveStop("u041", "bag");
    await (await import("/assets/storage/market.js")).saveTrip({ id: "u031", choice: "garden" });
  });
  await page.goto("/#/units/c05", { waitUntil: "domcontentloaded" });
  await page.locator('.chapter a[href="#/aoba"]').click();
  await page.locator(".aoba-map").waitFor();
  assert.equal(await page.locator(".aoba-pin").count(), 6);
  await width();
  await page.locator('.aoba-pin[href="#/unit/u042"]').click();
  await wait(42);
  await pair(1); await say(0); await err(/送出去/); await say(1);
  await say(0); await say(1); await say(0);
  await saved(/书本礼签/);
  await next(43);
  await say(0); await pair(1);
  await area.locator(".rail-primary").click(); await pair(0); await say(1);
  await saved(/爸爸/);
  assert.match(await area.locator("svg").getAttribute("aria-label"), /靠右/);
  await next(44);
  await say(1); await pair(1); await say(0);
  await saved(/蛋糕/);
  await next(45);
  await pair(0); await say(1); await pair(1); await err(/カメラ/); await pair(0); await say(0);
  await saved(/酒店/);
  await next(46);
  assert.match(await area.locator(".aoba-paper").innerText(), /ケーキ/);
  await say(1); await say(0); await pair(1); await say(0); await err(/いただく/); await say(1);
  await saved(/修改后/);
  await next(47);
  assert.match(await area.innerText(), /换你带我逛吧/);
  const pin = name => area.getByRole("button", { name, exact: true }).click();
  await say(1); await pair(0);
  await pin("语言学校"); await err(/语言学校/);
  await pin("面包店"); await pin("我的公寓"); await say(0);
  await saved(/面包店路线/);
  await area.getByText("再练一次").click(); await say(1); await pair(1);
  await pin("语言学校"); await pin("我的公寓"); await say(0);
  await saved(/学校路线/);
  assert.equal(await area.locator("a.aoba-pin").count(), 6);
  await area.locator('a[href="#/aoba/home"]').click();
  const home = page.locator(".aoba-hub");
  await home.locator(".aoba-flat").waitFor();
  assert.match(await home.locator(".rail-cue").innerText(), /おじゃまします！.*ケーキ/);
  await width();
  assert.equal(await home.locator(".aoba-collection details").count(), 6);
  assert.equal(await home.locator(".aoba-collection > a").count(), 2);
  for (const title of ["赤陶", "木地板", "书桌靠左"]) {
    const btn = home.getByRole("button", { name: title });
    await btn.click();
    await home.locator('button[aria-pressed="true"]').filter({ hasText: title }).waitFor();
  }
  const data = await page.evaluate(async () => {
    const backup = await import("/assets/storage/backup.js");
    const raw = await backup.exportProgress();
    await backup.clearProgress();
    await backup.importProgress(raw);
    const bad = JSON.parse(raw);
    bad.units.find(r => r.id === "journal:aoba:1").room.desk = "broken";
    let rejected = false;
    try { await backup.importProgress(JSON.stringify(bad)); } catch { rejected = true; }
    return { rejected, saved: JSON.parse(await backup.exportProgress()) };
  });
  assert.equal(data.rejected, true);
  assert.deepEqual(data.saved.cards, []);
  assert.equal(data.saved.units.length, 3);
  const record = data.saved.units.find(r => r.id === "journal:aoba:1");
  assert.deepEqual(record.room, { desk: "left", curtains: "coral", rug: "bare" });
  assert.deepEqual(record.visits, { u042: "book", u043: "father", u044: "cake", u045: "hotel", u046: "student", u047: "school" });
  await page.reload({ waitUntil: "domcontentloaded" });
  await home.locator(".aoba-flat").waitFor();
  assert.match(await home.locator(".aoba-flat svg").getAttribute("aria-label"), /靠左/);
  await page.locator('.aoba-nav a[href="#/aoba"]').click();
  await page.locator(".aoba-banner").waitFor();
  assert.equal(await page.locator(".aoba-pin.visited").count(), 6);
  await width();
});

scenario("海岸旅行六站串联天气、照片和返程任务，退房后重读七日旅记", async page => {
  await page.route("https://**/*", r => r.abort());
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 760 });
  page.setDefaultTimeout(3500);
  const scene = page.locator(".coast");
  const area = scene.locator(".rail-area");
  const visit = async n => {
    const id = "u0" + n;
    await page.goto("/#/unit/" + id, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(id => document.title.startsWith(id) && document.querySelector(".coast"), id);
    assert.equal(await page.evaluate(() => document.body.scrollWidth), 320);
    assert.equal(await page.locator(".dialogue .zh:visible").count(), 0);
    assert.doesNotMatch(await scene.innerText(), /null|undefined/);
  };
  const pair = i => area.locator(".rail-pair button").nth(i).click();
  const say = i => area.locator(".shop-answer").nth(i).click();
  const saved = async pattern => {
    await area.locator(".rail-record").waitFor();
    assert.match(await area.locator(".rail-record").innerText(), pattern);
    assert.equal(await page.evaluate(() => document.body.scrollWidth), 320);
  };
  const error = async expected => assert.match(await scene.locator(".shop-status").innerText(), expected);
  await visit(41);
  assert.match(await scene.innerText(), /0 \/ 7/);
  await page.evaluate(async () => {
    const { saveTrip } = await import("/assets/storage/market.js");
    const { saveStop } = await import("/assets/storage/rail.js");
    await saveTrip({ id: "u021", choice: "bread" });
    await saveTrip({ id: "u029", choice: "red" });
    await saveTrip({ id: "u031", choice: "garden" });
    await saveStop("u034", "west");
    await saveStop("u035", "rest");
  });
  await visit(36);
  assert.match(await scene.innerText(), /昨晚睡得好吗/);
  await say(0); await error(/经历|去过/);
  await say(1);
  await pair(1); await error(/泳/);
  await pair(0); await pair(1); await say(0);
  await saved(/看鸟/);
  await visit(37);
  assert.match(await scene.innerText(), /海鸟/);
  await pair(1); await say(1);
  const chip = i => area.locator(".shop-chip").nth(i).click();
  await chip(1); await error(/同时/);
  for (const index of [2, 0, 1]) await chip(index);
  await area.locator(".rail-primary").click();
  await saved(/山景/);
  await visit(38);
  assert.equal(await area.locator(".rail-audio .jp:visible").count(), 0);
  await pair(1); await error(/下午/);
  await pair(0); await pair(1);
  await area.locator(".rail-primary").click(); await say(0);
  await saved(/画廊/);
  await visit(39);
  assert.match(await area.innerText(), /红衬衫/);
  assert.match(await area.getByRole("img").getAttribute("aria-label"), /雨窗/);
  await pair(1); await say(1); await say(0); await error(/擅长/); await say(1);
  await saved(/哥哥/);
  await visit(40);
  await pair(1); await say(0); await error(/打勾/); await say(1);
  await saved(/待买票/);
  await visit(41);
  await pair(1); await error(/票/); await pair(0);
  await pair(1); await say(1); await say(1);
  assert.ok(await area.locator(".rail-pair button").last().isDisabled());
  await pair(0); await say(0); await say(1); await error(/否定/); await say(0);
  await saved(/找回/);
  assert.match(await area.innerText(), /青叶车票、茶屋明信片、红衬衫、旅行照/);
  assert.equal(await area.locator('a[href="#/challenge/c04"]').count(), 1);
  await area.locator(".rail-primary").click();
  assert.equal(await scene.locator(".trip-album[open] .album-page").count(), 7);
  assert.match(await scene.locator(".trip-album").innerText(), /7 \/ 7/);
  assert.equal(await scene.locator(".album-diary").count(), 7);
  await scene.locator(".album-page > summary").last().click();
  assert.equal(await scene.locator(".album-page[open] .album-diary").count(), 1);
  const savedEntries = await page.evaluate(async () => {
    const backup = await import("/assets/storage/backup.js");
    const text = await backup.exportProgress();
    await backup.clearProgress();
    await backup.importProgress(text);
    const { saveTrip } = await import("/assets/storage/market.js");
    await saveTrip({ id: "u030", choice: "refund" });
    const { saveStop } = await import("/assets/storage/rail.js");
    await saveStop("u038", "hill");
    return JSON.parse(await backup.exportProgress());
  });
  assert.equal(savedEntries.units.length, 2);
  assert.equal(savedEntries.cards.length, 0);
  await visit(39); await saved(/哥哥/);
  assert.match(await area.getByRole("img").getAttribute("aria-label"), /山间/);
  await visit(41); await saved(/找回/);
  assert.doesNotMatch(await area.innerText(), /红衬衫/);
});

scenario("机场接驳、电话定位、换乘问路和旅馆选择可重练，备份后接续次日", async page => {
  await page.route("https://**/*", r => r.abort());
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 780 });
  page.setDefaultTimeout(3500);
  const rail = page.locator(".rail");
  const body = rail.locator(".rail-area");
  const width = async () => assert.equal(await page.evaluate(() => document.body.scrollWidth), 320);
  const visit = async n => {
    const id = "u0" + n;
    await page.goto("/#/unit/" + id, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(id => document.title.startsWith(id) && document.querySelector(".rail"), id);
    await width();
    assert.equal(await page.locator(".dialogue .zh:visible").count(), 0);
    assert.doesNotMatch(await rail.innerText(), /undefined|null/);
  };
  const tap = text => body.getByText(text, { exact: true }).click();
  const pair = i => body.locator(".rail-pair button").nth(i).click();
  const choose = async line => {
    const answers = body.locator(".shop-answer");
    const options = await answers.evaluateAll(nodes => nodes.map(n => {
      const copy = n.cloneNode(true);
      copy.querySelectorAll("rt").forEach(rt => rt.remove());
      return copy.textContent;
    }));
    assert.ok(options.includes(line), JSON.stringify(options));
    await answers.nth(options.indexOf(line)).click();
  };
  const message = async pattern => assert.match(await rail.locator(".shop-status").innerText(), pattern);
  const saved = async pattern => {
    await body.locator(".rail-record").waitFor();
    assert.match(await body.locator(".rail-record").innerText(), pattern);
    await width();
  };
  await visit(32);
  await choose("はい、やっと着きました。");
  await pair(0);
  await choose("いいえ、乗りませんでした。");
  await message(/坐了车/);
  await choose("はい、乗りました。");
  await saved(/接驳车/);
  await visit(33);
  assert.match(await rail.innerText(), /接驳车/);
  await tap("接听");
  assert.equal(await rail.locator(".rail-audio .jp:visible").count(), 0);
  await tap("看日文");
  assert.equal(await rail.locator(".rail-audio .jp:visible").count(), 1);
  await pair(1);
  await choose("店の前で待ちました。");
  await message(/正在等/);
  await choose("店の前で待っています。");
  await choose("はい、一人で待っています。");
  await saved(/店门口/);

  await visit(34);
  assert.match(await rail.innerText(), /从店门口/);
  await pair(0);
  await message(/换乘站/);
  await pair(1);
  await body.getByRole("button", { name: "¥240" }).click();
  await message(/只能到中央/);
  await body.getByRole("button", { name: "¥420" }).click();
  const chip = i => body.locator(".shop-chip").nth(i).click();
  for (const i of [4, 1, 3, 2, 0]) await chip(i);
  await tap("确认上车");
  await message(/重排/);
  await tap("退回一块");
  await tap("退回一块");
  await chip(0);
  await chip(2);
  await tap("确认上车");
  await tap("看日文");
  assert.equal(await body.locator(".rail-audio details[open]").count(), 1);
  await width();
  await pair(0);
  await message(/中央换车/);
  await pair(1);
  await pair(1);
  await choose("すみません。バスはいくらですか。");
  await message(/问价钱/);
  await choose("すみません。ホテルはどちらですか。");
  assert.match(await rail.innerText(), /站员/);
  await pair(0);
  await choose("電車を降りてから、西の出口から歩きます。");
  await saved(/青叶西口/);
  await visit(35);
  assert.match(await body.innerText(), /从青叶站西口/);
  const unlock = async () => {
    await choose("うん、着いたよ。");
    await tap("503 室");
    await message(/305/);
    await tap("305 室");
    await body.locator(".rail-primary").click();
    assert.equal(await body.locator('svg[aria-label*="旅行箱已放"]').count(), 1);
  };
  await unlock();
  await pair(0);
  await choose("荷物を置いた後で、ちょっと寝たいです。");
  await saved(/先睡/);
  await tap("再练一次");
  await unlock();
  await pair(1);
  await choose("荷物を置いた後で、食事に行きます。");
  await saved(/出门吃饭/);
  const backup = await page.evaluate(async () => {
    const store = await import("/assets/storage/backup.js");
    const text = await store.exportProgress();
    await store.clearProgress();
    await store.importProgress(text);
    return JSON.parse(await store.exportProgress());
  });
  assert.deepEqual(backup.cards, []);
  assert.equal(backup.units.length, 1);
  assert.deepEqual(backup.units[0].entries, { u032: "bus", u033: "shop", u034: "west", u035: "dinner" });
  await page.reload({ waitUntil: "domcontentloaded" });
  await saved(/出门吃饭/);
  await rail.locator(".rail-journal summary").click();
  assert.equal(await rail.locator("article").count(), 4);
  assert.equal(await rail.locator(".rail-journal .rail-ticket").count(), 1);
  await width();
  await body.locator('a[href="#/unit/u036"]').click();
  await page.locator(".rail-morning").waitFor();
  assert.match(await page.locator(".rail-morning").innerText(), /昨晚那家店/);
});

async function shopVisit(page) {
  await page.route("https://**/*", r => r.abort());
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 740 });
  page.setDefaultTimeout(3500);
  const shop = page.locator(".market");
  const visit = async n => {
    const id = "u0" + n;
    await page.goto("/#/unit/" + id, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(id => document.title.startsWith(id) && document.querySelector(".market"), id);
    assert.equal(await page.evaluate(() => document.body.scrollWidth), 320);
    assert.doesNotMatch(await shop.innerText(), /null|undefined/);
    assert.equal(await page.locator(".dialogue").first().locator(".zh:visible").count(), 0);
  };
  const click = selector => shop.locator(selector).click();
  const tile = i => shop.locator(".shop-item").nth(i).click();
  const receipt = async balance => {
    await shop.locator(".shop-receipt").waitFor();
    assert.ok((await shop.locator(".shop-wallet").innerText()).includes(balance));
  };
  const choose = async line => {
    const replies = shop.locator(".shop-answer");
    const options = await replies.evaluateAll(nodes => nodes.map(n => {
      const copy = n.cloneNode(true);
      copy.querySelectorAll("rt").forEach(r => r.remove());
      return copy.textContent;
    }));
    assert.ok(options.includes(line), JSON.stringify(options));
    await replies.nth(options.indexOf(line)).click();
  };
  return { shop, visit, click, tile, receipt, choose };
}

scenario("茶屋座位写入明信片，试衣小票支持换码、退款和跨天回看", async page => {
  const { shop, visit, click, tile, receipt, choose } = await shopVisit(page);
  const tap = text => shop.getByText(text, { exact: true }).click();
  const status = async pattern => assert.match(await shop.locator(".shop-status").innerText(), pattern);
  const pack = "シャツは持って行かなければなりません。箱は持って行かなくてもいいです。";
  await visit(30);
  await tap("用样衣练习换码");
  await choose(pack);
  await receipt("¥3,000");

  await visit(27);
  await choose("靴で入ってはいけません。");
  await status(/疑问句/);
  await choose("靴で入ってもいいですか。");
  await tap("穿鞋进去");
  await status(/鞋柜/);
  await tap("脱鞋放进鞋柜");
  await tap("坐在庭院旁");
  await choose("ここに座ってもいいですか。");
  await receipt("¥3,000");
  await visit(28);
  assert.match(await shop.innerText(), /鸟鸣/);
  await tile(1);
  await tile(0);
  await click(".shop-primary");
  await status(/牛奶/);
  await tile(1);
  await click(".shop-primary");
  await choose("砂糖も牛乳も入れないでください。");
  await receipt("¥2,750");

  await visit(29);
  await tile(1);
  await tile(1);
  await choose("白いシャツは大きかったです。これにします。");
  await receipt("¥550");
  await visit(30);
  assert.match(await shop.innerText(), /已带小票 · 红衬衫/);
  await tile(1);
  await tap("换小一码");
  await status(/小票/);
  await tile(0);
  await tap("换小一码");
  await choose(pack);
  await receipt("¥550");
  await click(".shop-wallet");
  assert.match(await shop.locator(".bag-list").innerText(), /红衬衫 S/);
  await tap("查看第 1 天");
  assert.match(await shop.locator("dialog[open]").innerText(), /1,600/);
  await page.keyboard.press("Escape");
  await tap("修改选择");
  await tile(0);
  await tap("退货退款");
  await choose(pack);
  await receipt("¥2,750");
  await click(".shop-wallet");
  assert.doesNotMatch(await shop.locator(".bag-list").innerText(), /红衬衫/);
  await page.keyboard.press("Escape");

  await visit(31);
  assert.match(await shop.innerText(), /红茶/);
  await choose("静かで、");
  await choose("うるさいです。");
  await status(/否定/);
  await choose("うるさくないです。");
  await receipt("¥2,750");
  await page.reload({ waitUntil: "domcontentloaded" });
  await receipt("¥2,750");
  assert.match(await shop.innerText(), /庭院/);
  assert.equal(await shop.locator(".postcard-reply .mio-face").count(), 1);
  assert.equal(await shop.locator('a[href="#/challenge/c03"]').count(), 1);
  await click(".shop-wallet");
  assert.equal(await shop.locator("article").count(), 5);
});

scenario("商店街六站实走，预算不足可改午餐，手账跟随备份且分餐不重复消耗", async page => {
  const { shop, visit, click, tile, receipt, choose } = await shopVisit(page);
  const assemble = async () => {
    for (const i of [3, 1, 4, 0, 2]) await shop.locator(".shop-chip").nth(i).click();
    await click(".shop-primary");
  };
  await visit(21);
  assert.match(await shop.locator(".shop-wallet").innerText(), /1,600/);
  await shop.locator(".shop-grid button").last().click();
  await shop.locator(".shop-step").first().waitFor();
  assert.equal(await shop.locator(".shop-hint[open]").count(), 1);
  for (const name of ["增加面包", "增加蛋糕", "增加蛋糕"]) await shop.getByRole("button", { name }).click();
  await click(".shop-primary");
  await choose("パンを二つ、ケーキを一つください。");
  assert.match(await shop.innerText(), /没有扣款/);
  await choose("パンを一つ、ケーキを二つください。");
  await receipt("¥960");
  await visit(22);
  await tile(1); await tile(3); await click(".shop-primary");
  await choose("ラーメンを食べたいです。ジュースが欲しいです。");
  await receipt("¥240");
  await visit(23);
  assert.match(await shop.innerText(), /拉面/);
  await tile(0);
  await choose("魚が好きです。肉はあまり食べません。");
  await receipt("¥240");
  await visit(24);
  await tile(0);
  assert.match(await shop.innerText(), /少花/);
  await tile(1);
  await choose("りんごはみかんより高いです。みかんのほうが安いです。");
  await receipt("¥160");
  await visit(25);
  await tile(0);
  assert.ok(await shop.locator(".drinks, .drinks .shop-item").evaluateAll(items =>
    items.length === 4 && items.every(e => e.scrollWidth <= e.clientWidth + 1)));
  await tile(2);
  assert.match(await shop.innerText(), /还差 ¥20/);
  await click(".shop-wallet");
  await click('dialog a[href="#/unit/u022"]');
  await shop.getByText("修改选择").click();
  await tile(0); await tile(2); await click(".shop-primary");
  await choose("カレーを食べたいです。水が欲しいです。");
  await receipt("¥380");
  await visit(25);
  await tile(0); await tile(2);
  await choose("コーヒーです。飲み物の中で冷たいお茶が一番好きです。");
  await receipt("¥200");
  await visit(26);
  await assemble();
  await receipt("¥200");
  await shop.getByText("再练一次").click();
  await assemble();
  await receipt("¥200");
  await shop.locator(".shop-finale").waitFor();
  const saved = await page.evaluate(async () => {
    const s = await import("/assets/storage/backup.js");
    const text = await s.exportProgress();
    await s.clearProgress();
    await s.importProgress(text);
    return JSON.parse(await s.exportProgress());
  });
  assert.equal(saved.units.length, 1);
  assert.equal(saved.cards.length, 0);
  assert.equal(saved.units[0].orders.u026, "split");
  await page.reload({ waitUntil: "domcontentloaded" });
  await receipt("¥200");
  await click(".shop-wallet");
  assert.match(await shop.locator(".bag-list").innerText(), /蛋糕 ×1/);
  assert.equal(await shop.locator("article").count(), 6);
  await page.keyboard.press("Escape");
  await page.goto("/#/unit/u032");
  await page.waitForFunction(() => document.title.startsWith("u032"));
  assert.equal(await shop.count(), 0);
});
