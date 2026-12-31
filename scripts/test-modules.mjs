// 不需要浏览器或课程生成目录。检查模块边界、离线清单和学习规则。
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";

const site = new URL("../site/", import.meta.url);
const source = file => readFileSync(new URL(file, site), "utf8");

test("每课按需加载的场景与原始剧情表一致，普通课程无需剧情", async () => {
  const { sceneFor } = await import("../site/assets/domain/scenes.js");
  const expected = new Map();
  for (const [file, key, kind = file] of [
    ["first-act", "journey", "mio"], ["market", "shops"], ["rail", "stops"], ["coast", "coastStops"],
    ["aoba", "town"], ["north", "north"], ["detour", "detour", "north"],
    ["exhibit", "exhibit"], ["radio", "radio"], ["tea", "tea", "radio"],
  ]) {
    const data = await import("../site/assets/domain/" + file + ".js");
    for (const id of Object.keys(data[key])) expected.set(id, kind);
  }
  for (const { id } of JSON.parse(source("data/index.json"))) {
    assert.equal(sceneFor(id), expected.get(id) ?? null, id);
  }
});

test("单独导入学习数据模块不启动页面和语音服务", () => {
  const code = `
    const calls = [];
    globalThis.document = { readyState: "complete", addEventListener: name => calls.push(name) };
    globalThis.fetch = async url => { calls.push(url); return { ok: false }; };
    globalThis.speechSynthesis = { getVoices: () => [{ lang: "ja-JP" }] };
    await import("${site}assets/srs.js");
    process.stdout.write(JSON.stringify(calls));
  `;
  assert.deepEqual(JSON.parse(execFileSync(process.execPath, ["--input-type=module", "-e", code])), []);
});

test("业务模块与视图直接导入依赖，旧入口只保留兼容导出", () => {
  for (const file of ["lib.js", "srs.js"]) {
    assert.doesNotMatch(source("assets/" + file), /\bfunction\b/, file);
  }
  const files = readdirSync(new URL("assets/", site), { recursive: true });
  for (const file of files.filter(f => f.endsWith(".js"))) {
    const src = source("assets/" + file.replaceAll("\\", "/"));
    assert.doesNotMatch(src, /window\.__updateDue|from ["']\.\/(lib|srs)\.js/, file);
  }
});

test("离线安装清单覆盖所有站点模块", () => {
  const worker = source("sw.js");
  const files = readdirSync(new URL("assets/", site), { recursive: true });
  for (const file of files.filter(f => f.endsWith(".js"))) {
    assert.ok(worker.includes('"assets/' + file.replaceAll("\\", "/") + '"'), file);
  }
});

test("偏好设置使用原来的键，损坏的 JSON 不会阻止加载", async () => {
  const items = new Map([["lhBest", "bad"], ["favGrammar", '["g1"]'], ["ttsRate", "0.8"]]);
  globalThis.localStorage = {
    getItem: key => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, String(value)),
  };
  try {
    const files = readdirSync(new URL("assets/", site), { recursive: true });
    for (const name of files.filter(n => n.endsWith(".js") && !n.endsWith("preferences.js"))) {
      assert.doesNotMatch(source("assets/" + name.replaceAll("\\", "/")), /localStorage\.(getItem|setItem)/, name);
    }
    const { preferences } = await import("../site/assets/storage/preferences.js");
    assert.deepEqual(preferences.bestScores(), {});
    assert.deepEqual(preferences.favorites(), ["g1"]);
    assert.equal(preferences.speechRate(), 0.8);
    preferences.setKanaDay(3);
    assert.equal(items.get("kanaDay"), "3");
    preferences.setLevelOpen("N5", false);
    assert.equal(items.get("phaseOpen:N5"), "0");
    assert.equal(preferences.goalRoute(), "all");
    preferences.setGoalRoute("travel");
    assert.equal(items.get("goalRoute"), "travel");
    assert.equal(preferences.goalRoute(), "travel");
  } finally {
    delete globalThis.localStorage;
  }
});

test("词典按点击位置取最长词，阅读保留重复出现的词，重名取首条", async () => {
  const { buildWordIndex } = await import("../site/assets/domain/dictionary.js");
  const words = ["日本", "日本語", "本語", "語", "日本語"].map((w, i) => ({ w, i }));
  const index = buildWordIndex(words);
  assert.equal(index.byId.get(4), words[4]);
  assert.equal(index.at("日本語の本", 2), words[1]);
  assert.equal(index.at("語", 0), words[3]);
  assert.equal(index.at("日本語の本", 4), undefined);
  assert.deepEqual(index.matches("日本語と日本語").map(([at, len, w]) => [at, len, w.i]),
    [[0, 3, 1], [4, 3, 1]]);
});

test("检索只对原数据归一化一次，保留顺序和结果上限", async () => {
  const { searchIndex } = await import("../site/assets/domain/search.js");
  let calls = 0;
  const rows = ["ABC", "abc", "A", "bc", "abc"];
  const search = searchIndex(rows, row => { calls++; return [row, "中文"]; });
  assert.deepEqual(search("abc", 2), ["ABC", "abc"]);
  assert.deepEqual(search("中文", 10), rows);
  assert.deepEqual(search("c中", 10), []);
  assert.equal(calls, rows.length);
});

test("检索先排精确词形、读音、词首，再按原顺序补齐模糊结果", async () => {
  const { searchIndex } = await import("../site/assets/domain/search.js");
  const rows = [
    ["椅子", "いす", "椅子"], ["子供", "こども", "孩子"], ["甲", "子", ""],
    ["子", "こ", "孩子"], ["子", "し", ""], ["乙", "おつ", "子"],
  ];
  const find = searchIndex(rows, row => row, true);
  assert.deepEqual(find("子", 2), [rows[3], rows[4]]);
  assert.deepEqual(find("子", 6), [3, 4, 2, 1, 0, 5].map(i => rows[i]));
  assert.deepEqual(find("いす", 1), [rows[0]]);
  assert.deepEqual(find("子い", 5), []);
});

test("课程缓存合并并发请求，保留近期课程和基础表，淘汰长期未访问的课程", async t => {
  const { getJSON } = await import("../site/assets/core/resources.js");
  const requests = new Map();
  t.mock.method(globalThis, "fetch", async url => {
    requests.set(url, (requests.get(url) ?? 0) + 1);
    return { ok: true, json: async () => url.includes("units/") ? { drills: [] } : [] };
  });
  const unit = n => getJSON("data/units/u" + n + ".json");
  const base = await getJSON("data/index.json");
  const [first, shared] = await Promise.all([unit(1), unit(1)]);
  assert.equal(first, shared);
  for (let i = 2; i <= 64; i++) {
    await unit(i);
    assert.equal(await unit(1), first);
  }
  await unit(2);
  assert.equal(await getJSON("data/index.json"), base);
  assert.equal(requests.get("data/units/u1.json"), 1);
  assert.equal(requests.get("data/units/u2.json"), 2);
});

test("单次卡片统计与复习顺序一致，区分到期、未到期与新卡", async () => {
  const { summarizeCards } = await import("../site/assets/domain/review/cards.js");
  const now = new Date(2026, 11, 16, 14);
  const rows = [2, -2, 0, -3, -1].map(hour => ({
    id: hour, card: { due: new Date(+now + hour * 3600000).toISOString(), state: 2 },
  }));
  rows[0].lastReview = now.toISOString();
  rows.push(...Array.from({ length: 14 }, (_, i) => ({ id: "n" + i, card: { state: 0, due: now } })));
  const { stats, queue } = summarizeCards(rows, true, now);
  assert.deepEqual(stats, { total: 19, learned: 5, reviewedToday: 1, due: 4, fresh: 14 });
  assert.deepEqual(queue.slice(0, 5).map(r => r.id), [-3, -2, -1, "n0", 0]);
  assert.equal(queue.length, 14);
  assert.deepEqual(summarizeCards(rows, false, now), { stats, queue: [] });
});

test("队列按 3:1 穿插，新卡最多 10 张，徽标与实际数量一致", async () => {
  const s = await import("../site/assets/srs.js");
  assert.equal(typeof s.buildQueue, "function");
  const due = ["a", "b", "c", "d", "e", "f", "g"];
  const fresh = Array.from({ length: 13 }, (_, i) => i);
  const queue = s.buildQueue(due, fresh);
  assert.deepEqual(queue, ["a","b","c",0,"d","e","f",1,"g",2,3,4,5,6,7,8,9]);
  assert.equal(s.reviewCount({ due: due.length, fresh: fresh.length }), queue.length);
  assert.equal(s.buildQueue([], fresh).length, 10);
  assert.deepEqual(s.buildQueue(due, []), due);
});

test("打卡计算可指定当地日期，跨月和跨年不依赖数据库", async () => {
  const s = await import("../site/assets/srs.js");
  assert.equal(typeof s.summarizeCheckins, "function");
  const rows = ["2025-12-30", "2025-12-31", "2026-01-01"].map(d => ({ id: "checkin:" + d }));
  rows.push({ id: "u001" });
  const state = s.summarizeCheckins(rows, new Date(2026, 0, 2, 0, 10));
  assert.deepEqual([state.today, state.streak, state.longest, state.monthCount, state.total], [false, 3, 3, 1, 3]);
});

test("第一幕 21 站的日语回信、七处跨课选择和两条路线各自可回看", async () => {
  const { journey, pageFor } = await import("../site/assets/domain/first-act.js");
  const { validNotes } = await import("../site/assets/storage/journal.js");
  const ids = Array.from({ length: 21 }, (_, i) => "u" + String(i).padStart(3, "0"));
  assert.deepEqual(Object.keys(journey), ids);
  const branches = [];
  for (const id of ids) {
    const { first, other, from, art, place, time } = journey[id];
    assert.ok(art && place && time);
    assert.equal(pageFor(id, {}).ja, first.ja);
    if (from) {
      assert.ok(from < id && journey[from].first.replies.every(r => !r.retry));
      assert.equal(journey[from].from, "");
      branches.push(from);
      const notes = { [id]: first.replies.findIndex(r => !r.retry), [from]: 1 };
      const second = pageFor(id, notes);
      assert.equal(second.ja, other.ja);
      assert.equal(second.answer, undefined);
      assert.notEqual(first.lead, other.lead);
      notes[second.key] = other.replies.findIndex(r => !r.retry);
      assert.ok(validNotes(notes));
      assert.equal(pageFor(id, notes).answer, other.replies[notes[second.key]]);
      notes[from] = 0;
      assert.equal(pageFor(id, notes).answer, first.replies[notes[id]]);
    }
    for (const scene of [first, other].filter(Boolean)) {
      assert.ok(scene.lead && scene.replies.length === 2);
      const valid = scene.replies.filter(r => !r.retry);
      assert.ok(valid.length && scene.replies.every(r => r.feedback));
      for (const line of [scene, ...scene.replies, ...valid.map(r => r.reaction)]) {
        assert.ok(line?.ja && line.zh, id);
        assert.doesNotMatch(line.ja.replace(/\{[^|]+\|[ぁ-ゖ]+\}/g, ""), /[{}|一-龥]/, id);
      }
    }
  }
  assert.equal(branches.length, 7);
  assert.deepEqual(branches, ids.filter(id => journey[id].first.replies.every(r => !r.retry)));
  for (const bad of [[], { u021: 1 }, { u002: 2 }, { "u001-b": "0" }]) assert.ok(!validNotes(bad));
});

test("青叶町的六个地点与两条步行路线相符，跳课、换家具与重练互不覆盖", async () => {
  const { blocks, town, walks, validTown, changeTown, summerIds, outingIds } = await import("../site/assets/domain/aoba.js");
  const { northIds } = await import("../site/assets/domain/north.js");
  const { detourIds } = await import("../site/assets/domain/detour.js");
  const { exhibitIds, exhibit } = await import("../site/assets/domain/exhibit.js");
  const { radioIds } = await import("../site/assets/domain/radio.js");
  assert.deepEqual(exhibitIds, Array.from({ length: 17 }, (_, i) => "u0" + (74 + i)));
  assert.equal(new Set(Object.values(exhibit).map(s => s.place)).size, 17);
  for (const s of Object.values(exhibit)) {
    assert.ok(s.intro && s.prompt && s.answers[s.correct] && s.hint && s.task && s.why);
    assert.equal(new Set(s.answers).size, 2);
    assert.equal(Object.keys(s.choices).length, 2);
    for (const [label, line, translation, other] of Object.values(s.choices)) {
      assert.ok(label && line && translation && other && line !== other && s.audio[1]);
      for (const text of [s.audio[0], line, other])
        assert.doesNotMatch(text.replace(/\{[^|]+\|[ぁ-ゖ]+\}/g, ""), /[{}|一-龥]/, s.place);
    }
  }
  assert.deepEqual(detourIds, Array.from({ length: 11 }, (_, i) => "u0" + (63 + i)));
  const ids = Object.keys(town);
  const { teaIds } = await import("../site/assets/domain/tea.js");
  assert.deepEqual([...blocks.flat().sort(), ...summerIds, ...outingIds, ...northIds, ...detourIds, ...exhibitIds, ...radioIds, ...teaIds], ids);
  assert.deepEqual(northIds, ["u058", "u059", "u060", "u061", "u062"]);
  assert.deepEqual(outingIds, ["u054", "u055", "u056", "u057"]);
  assert.deepEqual(summerIds, ["u048","u049","u050","u051","u052","u053"]);
  for (const path of Object.values(walks)) {
    assert.equal(path[0], "u047");
    assert.equal(path.at(-1), "u043");
    for (let i = 1; i < path.length; i++) {
      const a = blocks.flat().indexOf(path[i-1]), b = blocks.flat().indexOf(path[i]);
      assert.equal(Math.abs(a % 3 - b % 3) + Math.abs(Math.floor(a / 3) - Math.floor(b / 3)), 1);
    }
  }
  const empty = { visits: {}, room: {} };
  for (const id of ids) for (const choice of Object.keys(town[id].choices)) {
    assert.ok(validTown(changeTown(empty, { id, choice }, {})));
  }
  const home = changeTown(empty, null, { curtains: "ochre", desk: "right" });
  const move = changeTown(home, { id: "u043", choice: "friend" }, { desk: "left" });
  const snack = changeTown(move, { id: "u044", choice: "cake" }, {});
  const replay = changeTown(snack, { id: "u044", choice: "bread" }, {});
  assert.deepEqual(replay, { room: { curtains: "ochre", desk: "left" }, visits: { u043: "friend", u044: "bread" } });
  assert.equal(snack.visits.u044, "cake");
  for (const bad of [null, {}, { visits: [], room: {} }, { ...home, room: { rug: "purple" } },
    { ...home, visits: { u047: "book" } }, { ...home, visits: { u044: ["bread"] } }, { ...home, visits: { u048: "school" } },
    { ...home, visits: { u057: "bridge" } }, { ...home, visits: { u058: "mio" } },
    { ...home, visits: { u060: "east" } }, { ...home, visits: { u063: "tea" } }]) {
    assert.ok(!validTown(bad));
  }
});

test("青叶町电台的两种拍法和各站回话都能独立读写", async () => {
  const { photos, radio, radioIds } = await import("../site/assets/domain/radio.js");
  const { changeTown, validTown } = await import("../site/assets/domain/aoba.js");
  const { exhibit } = await import("../site/assets/domain/exhibit.js");
  assert.deepEqual(radioIds, Array.from({ length: 22 }, (_, i) => "u" + String(i + 91).padStart(3, "0")));
  const { tea, teaIds, letters } = await import("../site/assets/domain/tea.js");
  assert.deepEqual(teaIds, Array.from({ length: 23 }, (_, i) => "u" + (i + 113)));
  assert.deepEqual(Object.keys(letters), Object.keys(tea.u117.choices));
  assert.notEqual(letters.warm.audio[0], letters.loud.audio[0]);
  assert.deepEqual(Object.keys(photos), Object.keys(exhibit.u090.choices));
  const initial = { room: { rug: "clay" }, visits: { u090: "smile" } };
  for (const [id, stop] of Object.entries({ ...radio, ...tea })) {
    assert.equal(Object.keys(stop.choices).length, id === "u108" ? 3 : 2);
    for (const [choice, [name, line, zh, other, reply, translation]] of Object.entries(stop.choices)) {
      const question = id === "u091" ? photos[choice] : stop;
      const saved = changeTown(initial, { id, choice }, {});
      assert.deepEqual(saved.visits, { u090: "smile", [id]: choice });
      assert.ok(name && line && zh && reply && translation && question.audio[1]);
      assert.equal(new Set(question.answers).size, 2);
      assert.ok(question.answers[question.correct] && question.hint);
      if (id === "u091") assert.equal(question.chunks.join(""), line);
      else assert.ok(other && other !== line);
      for (const text of [question.audio[0], line, other, reply].filter(Boolean)) {
        assert.doesNotMatch(text.replace(/\{[^|]+\|[ぁ-ゖ]+\}/g, ""), /[{}|一-龥]/, id);
      }
    }
  }
  assert.ok(!validTown({ room: {}, visits: { u096: "window" } }));
  const recorded = changeTown({ room: {}, visits: { u096: "friend", u105: "wait" } }, { id: "u112", choice: "dance" });
  const interview = changeTown(recorded, { id: "u108", choice: "signal" });
  const revised = changeTown(interview, { id: "u105", choice: "own" });
  assert.deepEqual(revised.episode, { topic: "friend", source: "wait" });
  assert.deepEqual(changeTown(revised, { id: "u112", choice: "story" }).episode, { topic: "signal", source: "own" });
  const both = changeTown(revised, { id: "u135", choice: "friend" });
  const picked = changeTown(both, { id: "u132", choice: "door" });
  assert.deepEqual(picked.finale, { listener: "both", clip: "sample", detail: "rain" });
  assert.deepEqual(picked.episode, recorded.episode);
  assert.equal(changeTown(picked, { id: "u135", choice: "place" }).finale.clip, "door");
  assert.ok(!validTown({ ...picked, finale: { ...picked.finale, clip: "unapproved" } }));
  assert.ok(!validTown({ ...picked, finale: undefined }));
  assert.ok(!validTown({ ...initial, finale: both.finale }));
  assert.ok(!validTown({ ...initial, episode: recorded.episode }));
  assert.ok(!validTown({ ...recorded, episode: { topic: "fake", source: "wait" } }));
});

test("海岸行程允许跳课，不允许把上一站的选择或非法金额混入旅记", async () => {
  const { coastStops, shirtInPhoto, photoScene } = await import("../site/assets/domain/coast.js");
  const { validJourney } = await import("../site/assets/domain/rail.js");
  for (const [id, item] of Object.entries(coastStops)) {
    for (const [key, row] of Object.entries(item.choices)) {
      assert.ok(validJourney({ [id]: key }));
      assert.ok(row.label && row.line && row.zh);
    }
  }
  for (const wrong of [{ u038: "sea" }, { u039: "red" }, { u041: "ticket" }, { u042: "bag" }, { u040: 0 }]) {
    assert.ok(!validJourney(wrong));
  }
  assert.equal(photoScene({ u037: "hills" }), "hill");
  assert.equal(photoScene({ u037: "hills", u038: "rain" }), "rain");
  assert.equal(shirtInPhoto({ u029: "red", u030: "refund" }), null);
  assert.equal(shirtInPhoto({ u029: "white", u030: "swap" }), "white");
});

test("第三天行程兼容跳课，备份只接受四站的有效选择", async () => {
  const { stops, validJourney, nextMorning, boarding } = await import("../site/assets/domain/rail.js");
  assert.deepEqual(Object.keys(stops), ["u032", "u033", "u034", "u035"]);
  assert.ok(validJourney({}));
  for (const [id, stop] of Object.entries(stops)) {
    for (const key of Object.keys(stop.choices)) assert.ok(validJourney({ [id]: key }));
  }
  for (const bad of [[], null, { u035: "bus" }, { u034: "east" }, { u032: ["bus"] },
    { u033: "constructor" }, { u036: "rest" }, { fare: 100 }]) assert.ok(!validJourney(bad));
  assert.notEqual(nextMorning("rest"), nextMorning("dinner"));
  assert.equal(nextMorning(undefined), "");
  assert.equal(boarding.join("").replace(/\{([^|]+)\|[^}]+\}/g, "$1"), "電車に乗る前に、切符を買います。");
});

test("商店街分日记账，售后关联原小票，样衣和重练不能重复退款", async () => {
  const { ledger, validOrders, changeOrder } = await import("../site/assets/domain/market.js");
  const { validTrip } = await import("../site/assets/storage/market.js");
  const morning = { u024: "orange", u027: "window", u028: "coffee" };
  const demo = changeOrder(morning, "u030", "demo");
  assert.equal(ledger(demo).balance, 1520);
  assert.equal(ledger(demo, 2).balance, 2700);
  const purchase = changeOrder(demo, "u029", "white");
  assert.equal(purchase.u030, undefined);
  assert.equal(ledger(purchase, 2).balance, 500);
  assert.equal(ledger(purchase).bag.white, 1);
  const refund = changeOrder(purchase, "u030", "refund");
  assert.ok(validTrip({ mode: "solo", orders: refund }));
  assert.equal(ledger(refund, 2).balance, 2700);
  assert.equal(ledger(refund).bag.white, undefined);
  assert.deepEqual(changeOrder(refund, "u030", "refund"), refund);
  const exchange = changeOrder(refund, "u030", "swap");
  assert.equal(ledger(exchange, 2).balance, 500);
  assert.equal(ledger(exchange).bag.white, 1);
  const newColor = changeOrder(refund, "u029", "red");
  assert.equal(newColor.u030, undefined);
  assert.equal(ledger(newColor, 2).balance, 500);
  assert.deepEqual(ledger(newColor, 2).bag, { bread: 0, cake: 0, orange: 1, red: 1 });
  assert.equal(ledger(newColor).receipts.length, 1);
  assert.equal(ledger(newColor, 2).receipts.length, 3);
  assert.throws(() => changeOrder(morning, "u030", "refund"), /小票/);
  for (const bad of [{ u030: "swap" }, { u030: "refund" }, { ...purchase, u030: "demo" },
    { u029: "blue" }, { u028: "water" }, { ...refund, balance: 3000 }]) assert.ok(!validOrders(bad));
});

test("第二幕商店街按小票重新结算，改单、分蛋糕、跳课和备份不会虚增消费", async () => {
  const { ledger, order, changeOrder, options, validOrders, budget } = await import("../site/assets/domain/market.js");
  const { validTrip } = await import("../site/assets/storage/market.js");
  assert.equal(budget, 1600);
  for (const [id, choices] of Object.entries(options)) {
    for (const choice of choices) {
      const row = order(id, choice);
      assert.ok(row.line && row.reply && row.hint && Number.isInteger(row.cost));
      assert.notEqual(row.wrong, row.line);
    }
  }
  const first = changeOrder({}, "u021", "bread");
  const changed = changeOrder(first, "u021", "cake");
  assert.equal(ledger(first).balance, 1100);
  assert.equal(ledger(changed).balance, 960);
  assert.deepEqual(changeOrder(changed, "u021", "cake"), changed);
  const lunch = changeOrder(changed, "u022", "ramen.juice");
  const fruit = changeOrder(lunch, "u024", "orange");
  assert.throws(() => changeOrder(fruit, "u025", "coffee.cold"), /还差 ¥20/);
  assert.equal(ledger(fruit).balance, 160);
  const less = changeOrder(fruit, "u022", "curry.water");
  const tea = changeOrder(less, "u025", "coffee.tea");
  assert.equal(ledger(tea).balance, 130);
  const shared = changeOrder(tea, "u026", "split");
  assert.deepEqual(ledger(shared).bag, { bread: 1, cake: 1, orange: 1 });
  assert.deepEqual(changeOrder(shared, "u026", "split"), shared);
  assert.equal(ledger(changeOrder(shared, "u021", "bread")).bag.cake, 0);
  assert.throws(() => changeOrder({}, "u026", "split"), /没有蛋糕/);
  assert.equal(ledger(changeOrder({}, "u026", "sample")).balance, budget);
  assert.ok(validTrip({ mode: "guide", orders: shared }));
  assert.ok(!validTrip({ mode: "invalid", orders: shared }));
  for (const bad of [[], null, { price: -10 }, { u026: "split" }, { u022: "water" },
    { u024: "apple" }, { ...fruit, u025: "coffee.tea" }]) assert.ok(!validOrders(bad));
});
