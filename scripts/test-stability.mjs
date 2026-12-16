// 先运行 npm run serve，再用 node scripts/test-stability.mjs [端口]。
// 仅此浏览器测试需要 Playwright 和 Chromium。也可用 PLAYWRIGHT_CORE 指向本机已有的驱动包。
// 每个用例都创建独立的临时浏览器上下文，绝不接触日常浏览器的进度。
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || "playwright");
const baseURL = "http://127.0.0.1:" + Number(process.argv[2] ?? 8080);
let browser;
before(async () => { browser = await chromium.launch(); });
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

scenario("语法标题的括号说明在手册、课程索引和课文中均为简体中文", async (page) => {
  const titles = await page.evaluate(async () => {
    const { getJSON } = await import("/assets/core/resources.js");
    const [grammar, index, unit] = await Promise.all([
      getJSON("/data/grammar.json"), getJSON("/data/index.json"), getJSON("/data/units/u001.json"),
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

scenario("课程地图只创建展开级别的卡片，折叠后再展开没有重复", async page => {
  await page.route("https://**/*", r => r.abort());
  await page.goto("/#/units", { waitUntil: "domcontentloaded" });
  await page.locator(".phase-block.open .unit-card").first().waitFor();
  assert.equal(await page.locator(".phase-block:not(.open) .unit-card").count(), 0);
  const block = page.locator(".phase-block").nth(1);
  const head = block.locator(".phase-head");
  await head.click();
  const count = await block.locator(".unit-card").count();
  assert.ok(count > 0);
  await head.click();
  await head.click();
  assert.equal(await block.locator(".unit-card").count(), count);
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
  for (const [path, selector] of [["", ".start-card"], ["units", ".unit-card"], ["unit/u002", ".foot-nav"], ["review", "h1.page"], ["settings", ".theme-row"]]) {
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

scenario("刚安装完就断网，主屏入口及六份基础数据都可用", async (page, context) => {
  await page.evaluate(async () => {
    await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise(resolve => navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true }));
    }
  });
  await context.setOffline(true);
  const missing = await page.evaluate(async () => {
    const names = ["index", "words-lite", "grammar", "phrases", "kana", "listening"];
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

scenario("v1 备份保留复习状态、成绩、任务和打卡，导入后可继续评分", async (page) => {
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
  await page.evaluate(() => start([unit.drills[1]]));
  assert.match(await page.locator(".ex-prompt").innerText(), /一类自动词.*辅助动词/);
  assert.equal(await page.evaluate(() => unit.sentences[4].zh), "他是医生吗？");
  assert.equal(await page.evaluate(async () => {
    const original = await (await fetch("data/units/u002.json")).json();
    return unit.sentences.every((s, i) => s.ja === original.sentences[i].ja);
  }), true);
});

scenario("手机配对逐行对齐、标记对应编号，重新分配不会重复占用", async (page) => {
  await mobileLesson(page);
  await page.evaluate(() => start([unit.drills.find(d => d.type === "match")]));
  const grid = page.locator(".match-grid");
  const left = grid.getByText("その", { exact: true });
  const other = grid.getByText("あなた", { exact: true });
  const right = grid.getByText("你", { exact: true });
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
  assert.equal(await page.evaluate(() => window.unit.drills[6].type), "zh2ja");
  await page.evaluate(() => start([unit.drills[6], unit.drills[2]]));
  assert.match(await page.locator(".badge").last().innerText(), /助词/);
  const correct = await page.evaluate(() => unit.drills[2].answer);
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
