import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { checkDeterminism } from "./check-determinism.mjs";
import { publishSite } from "./lib/site-publish.mjs";
import { buildSiteData } from "./lib/site-data.mjs";

function fixture() {
  return {
    words: [{ id: "w1", w: "学生", r: "がくせい", zh: "学生", pos: { raw: "名", isNoun: true }, audio: "absent.mp3" }],
    grammar: [{ id: "wa", pattern: "〜は", examples: [{ ja: "私は学生です。", en: "I am a student." }] }],
    units: [{ id: "u001", chapterId: "c01", level: "N5", stage: 1, index: 1, newWordIds: ["w1"], grammar: ["wa"],
      grammarPatterns: ["〜は"], sentences: [{ ja: "私は学生です。", zh: "我是学生。", wordIds: ["w1"] }] }],
    grammarZh: { wa: { note: "表示话题", counter: [] } },
    examplesZh: { "私は学生です。": "我是学生。" }, media: new Set(),
  };
}

test("排课按首教顺序放置例句并去重，同一输入可以重复使用", async () => {
  const { buildCurriculum } = await import("./lib/curriculum.mjs");
  const phrase = { ja: "学生は読書する。", zh: "学生读书。" };
  const words = [
    { id: "w1", w: "学生", level: "N5", difficulty: 1, sentences: [phrase] },
    { id: "w2", w: "読書", level: "N4", difficulty: 2, sentences: [] },
  ];
  const extra = [{ ...phrase, wordIds: ["w1", "w2"] }];
  const first = buildCurriculum(words, [], extra);
  assert.deepEqual(first, buildCurriculum(words, [], extra));
  assert.deepEqual(first.units.map(u => u.id), ["u001", "u002"]);
  assert.deepEqual(first.units.map(u => u.sentences.length), [0, 1]);
  assert.equal(first.report.sentences.rejected.duplicate, 1);
  assert.equal(first.report.spiral.wordsWithLaterReview, 1);
});

test("验收独立检查语法遗漏，后续课程复现按词条去重", async () => {
  const { evaluateCurriculum } = await import("./lib/curriculum-lint.mjs");
  const { words, grammar, units } = fixture();
  units.push({ ...units[0], id: "u002", index: 2, grammar: [], newWordIds: [] });
  const passing = evaluateCurriculum(words, grammar, units);
  assert.equal(passing.verdict, "PASS");
  assert.equal(passing.rules.R4.pass, true);
  units[0].grammar = [];
  const failing = evaluateCurriculum(words, grammar, units);
  assert.equal(failing.verdict, "FAIL");
  assert.deepEqual(failing.rules.R3.missing, ["wa"]);
});

test("原始素材可放在工作树外，压缩包路径含空格也能读取", async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "jpstudy raw-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, "中文 示例.tsv.bz2");
  fs.writeFileSync(file, Buffer.from("QlpoOTFBWSZTWWus1wwAAAIAMQCAAgKBQCAAIhhoMAqoGF3JFOFCQa6zXDA=", "base64"));
  const { rawDirectory, readBzip2 } = await import("./lib/inputs.mjs");
  assert.equal(rawDirectory({ JPSTUDY_RAW: root }), root);
  assert.equal(readBzip2(file), "日语");
});

test("独立生成不改输入，编号、例句翻译、听写和题数可复现", () => {
  const source = fixture();
  const original = structuredClone(source);
  const { files, report } = buildSiteData(source);
  assert.deepEqual(source, original);
  assert.deepEqual(buildSiteData(source).files, files);
  assert.deepEqual(files.get("index.json").map(u => u.id), ["u000", "u001"]);
  assert.equal(files.get("grammar.json")[0].examples[0].zh, "我是学生。");
  assert.equal(files.get("words-lite.json")[0].a, null);
  assert.equal(files.get("listening.json").at(-1).zh, "我是学生。");
  assert.equal(report.drillsTotal, files.get("units/u001.json").drills.length);
});

test("发布前拒绝重复编号、无效引用、不安全的课号和漏译", () => {
  for (const [change, message] of [
    [s => s.words.push(s.words[0]), /重复.*w1/],
    [s => s.units[0].id = "../u001", /课号/],
    [s => s.units[0].newWordIds.push("unknown"), /u001.*unknown/],
    [s => s.units[0].grammar.push("missing"), /u001.*missing/],
    [s => s.grammarZh = {}, /wa.*中文讲解/],
    [s => s.examplesZh = {}, /wa.*私は学生/],
  ]) {
    const source = fixture();
    change(source);
    assert.throws(() => buildSiteData(source), message);
  }
});

test("发布失败保留旧数据，成功后清理过期单元，跳过媒体时不动音频", t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "jpstudy-publish-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const folder of ["site/data", "site/media", "data", "content", "public/media"]) {
    fs.mkdirSync(path.join(root, folder), { recursive: true });
  }
  const file = name => path.join(root, name);
  const write = (name, data) => fs.writeFileSync(file(name), JSON.stringify(data));
  const source = fixture();
  for (const key of ["words", "grammar", "units"]) write("data/" + key + ".json", source[key]);
  write("content/grammar-zh.json", source.grammarZh);
  write("content/grammar-examples-zh.json", {});
  write("content/phrases.json", { phraseCats: [] });
  write("content/curriculum-stages.json", { stages: [
    { id: "s1", order: 1, jlptMap: { primary: "N5" }, chapters: [
      { id: "c01", unitRange: ["u000", "u001"], grammarIds: [], topics: ["居住"], lifeTasks: ["甲", "乙", "丙"], phraseCatIds: [] },
    ] },
  ] });
  write("site/data/old.json", "old");
  write("site/media/old.mp3", "old");
  write("public/media/new.mp3", "new");
  assert.throws(() => publishSite(root), /wa/);
  assert.equal(fs.readFileSync(file("site/data/old.json"), "utf8"), '"old"');
  write("content/grammar-examples-zh.json", source.examplesZh);
  // 在现有预览目录中保留标志文件，校验期间不允许重建或替换它。
  const original = fs.statSync(file("site/data/old.json"));
  assert.match(checkDeterminism(root), /^[a-f0-9]{64}$/);
  assert.equal(fs.statSync(file("site/data/old.json")).ino, original.ino);
  publishSite(root, { noMedia: true });
  assert.equal(fs.existsSync(file("site/data/old.json")), false);
  assert.ok(fs.existsSync(file("site/data/units/u000.json")));
  assert.ok(fs.existsSync(file("site/media/old.mp3")));
  const move = fs.renameSync;
  const mock = t.mock.method(fs, "renameSync", (src, dest) => {
    if (dest === file("site/data") && path.basename(src) === "data") throw new Error("模拟目录占用");
    return move(src, dest);
  });
  assert.throws(() => publishSite(root), /模拟目录占用/);
  mock.mock.restore();
  assert.ok(fs.existsSync(file("site/data/units/u001.json")));
  assert.ok(fs.existsSync(file("site/media/old.mp3")));
  publishSite(root);
  assert.deepEqual(fs.readdirSync(file("site/media")), ["new.mp3"]);
  write("public/media/manifest.json", { "new.mp3": 5 });
  write("public/media/absent.mp3", "上一批遗留");
  publishSite(root);
  assert.deepEqual(fs.readdirSync(file("site/media")).sort(), ["manifest.json", "new.mp3"]);
  assert.equal(JSON.parse(fs.readFileSync(file("site/data/words-lite.json")))[0].a, null);
  assert.deepEqual(fs.readdirSync(file("site")).sort(), ["data", "media"]);
});

test("同一难度带轮流分配篇章主题词，跨带不抢词", async () => {
  const { buildCurriculum } = await import("./lib/curriculum.mjs");
  const stage = { jlptMap: { primary: "N3" } };
  const chapters = new Map([[0, {}]]);
  for (let i = 1; i <= 4; i++) chapters.set(i, { stage,
    chapter: { id: "c" + i, topics: [i <= 2 ? "饮食" : "交通"], grammarIds: [] } });
  const words = Array.from({ length: 80 }, (_, i) => ({
    id: "w" + i, level: "N3", difficulty: i < 40 ? 30 : 40, sentences: [],
    ...(i < 6 || i >= 46 ? { w: "ごはん", zh: "米饭" } : { w: "駅", zh: "车站" }),
  }));
  const { units } = buildCurriculum(words, [], [], chapters);
  assert.deepEqual(units.map(u => u.newWordIds.filter(id => words[Number(id.slice(1))].w === "駅").length),
    [17, 17, 3, 3]);
  for (const u of units) {
    assert.ok(u.newWordIds.every(id => words[Number(id.slice(1))].difficulty === (u.index <= 2 ? 30 : 40)));
  }
});

test("V2 发行数据覆盖九幕、26 篇与全词表，语法按配额匀散且重点在指定篇章", async () => {
  const { chapterMap } = await import("./lib/curriculum.mjs");
  const read = file => JSON.parse(fs.readFileSync(new URL("../site/data/" + file + ".json", import.meta.url)));
  const { stages } = read("curriculum-stages");
  const index = read("index"), grammar = read("grammar"), words = read("words-lite");
  const refs = chapterMap(stages, grammar, read("phrases"));
  const chapters = stages.flatMap(s => s.chapters);
  assert.deepEqual([stages.length, chapters.length, index.length, refs.size], [9, 26, 546, 546]);
  assert.equal(new Set(chapters.flatMap(c => c.phraseCatIds)).size, 16);
  const assigned = index.flatMap(u => u.wordIds);
  assert.equal(assigned.length, 10645);
  assert.deepEqual(new Set(assigned), new Set(words.map(w => w.i)));
  for (const [n, u] of index.entries()) {
    const { stage, chapter } = refs.get(n);
    assert.equal(u.chapterId, chapter.id);
    const unit = read("units/" + u.id);
    if (!n) assert.equal(u.scene, chapter.scene);
    else if (n <= 135 || unit.lesson) {
      const { lesson, words, sentences, drills } = unit;
      assert.equal(u.scene, lesson.title);
      if (lesson.signs) assert.ok(lesson.caption && lesson.signs.every(row => row.length === 4 && row.every(Boolean)));
      assert.equal(u.keyLine, sentences[0].ja);
      assert.ok(lesson.goal && lesson.task && lesson.tip && lesson.turns >= 4);
      assert.ok(lesson.phraseCatIds.every(id => read("phrases").phraseCats.some(c => c.id === id)));
      const dialogue = sentences.slice(0, lesson.turns);
      assert.ok(dialogue.every(s => s.src === "dialogue" && s.zh && s.ruby.map(r => r[0]).join("") === s.ja));
      if (n <= 10) assert.equal(sentences.length, lesson.turns);
      if (n <= 135) {
        assert.equal(new Set(lesson.roles).size, 2, u.id);
        assert.ok(lesson.roles.includes("你") && lesson.turns % 2 === 0, u.id);
        assert.ok(lesson.signs.length >= 2 && (lesson.model || lesson.swap?.answers.length), u.id);
        const target = lesson.chunks.join("");
        assert.ok(dialogue.some(s => s.ja === target), u.id);
        assert.ok(drills.some(d => d.type === "order" && d.answer === target), u.id);
      }
      const core = words.filter(w => w.inDialogue);
      if (n >= 74 && n <= 135) {
        assert.equal(lesson.turns, 6);
        assert.ok(core.length && lesson.checks.length >= 2, u.id);
      }
      if (u.level === "N5") assert.ok(core.length >= 2 && core.every(w => dialogue.some(s => s.ja === w.ex[0].ja)), u.id);
      else assert.ok(core.every(w => dialogue.some(s => s.ja === w.ex[0].ja)), u.id);
      assert.equal(drills[0].prompt, lesson.checks[0].prompt);
      assert.equal(drills.filter(d => d.type === "listen").length, 2);
      assert.ok(!drills.some(d => d.type === "conjugate"));
      for (const d of drills) {
        if (d.text || d.ja) assert.ok(dialogue.some(s => s.ja === (d.text ?? d.ja)), u.id);
        if (d.pairs) {
          assert.equal(new Set(d.pairs.map(p => p[0])).size, 5);
          assert.equal(new Set(d.pairs.map(p => p[1])).size, 5);
        }
      }
      if (n === 1) {
        assert.deepEqual(lesson.signs.map(([arrow, w]) => [arrow, w]), [["←", "バス停"], ["→", "出口"], ["↑", "トイレ"]]);
        assert.equal(drills[0].answer, "出口 →");
        assert.deepEqual(unit.grammar.map(g => g.id), ["wa", "desu", "ka-question"]);
        assert.deepEqual(words.map(w => w.w).slice(0, 5), ["出口", "駅", "地下鉄", "トイレ", "バス停"]);
      }
      if (u.id === "u045") {
        assert.match(lesson.task, /旅伴/);
        assert.match(dialogue[0].ja, /ホテル/);
      }
    } else {
      assert.equal(u.scene, unit.focus.title);
      if (u.level === "N4") assert.ok(unit.focus.task && unit.focus.task.length > 10, u.id);
      assert.equal(u.keyLine, unit.focus.ja);
      assert.equal(unit.focus.review, !u.g.length);
      assert.equal(unit.drills[0].prompt, unit.focus.ja);
      assert.equal(unit.drills[0].answer, unit.focus.zh);
    }
    for (const d of unit.drills) if (d.options) {
      assert.ok(d.options.includes(d.answer) && d.options.length >= 2, u.id);
      assert.equal(new Set(d.options).size, d.options.length);
    }
    assert.equal(u.level, stage.jlptMap.primary);
    assert.equal(u.wc, u.wordIds.length);
    assert.equal(u.n, n);
  }
  for (const chapter of chapters) {
    const ids = new Set(index.filter(u => u.chapterId === chapter.id).map(u => u.id));
    for (const gid of chapter.grammarIds) assert.ok(ids.has(grammar.find(g => g.id === gid).unitId), gid);
    assert.ok(words.some(w => ids.has(w.u) && w.topics.some(t => chapter.topics.includes(t))), chapter.id);
  }
  for (const level of ["N5", "N4", "N3", "N2", "N1"]) {
    const units = index.filter(u => u.level === level && u.n);
    const count = grammar.filter(g => g.level === level).length;
    if (level === "N5") {
      assert.equal(new Set(units.map(u => u.scene)).size, 41);
      assert.ok(units.every(u => u.g.length > 0 && u.g.length <= 3));
      assert.equal(units.flatMap(u => u.g).length, count);
      continue;
    }
    let seen = 0;
    for (const [i, u] of units.entries()) {
      seen += u.g.length;
      assert.equal(seen, Math.round(count * (i + 1) / units.length));
      if (!u.g.length) assert.ok(units[i - 1]?.g.length);
    }
  }
});

test("能力护照处理跳课和全程完成，推定进度不计入语法或练习达标", async () => {
  const { milestones, examProgress } = await import("../site/assets/domain/curriculum.js");
  const read = file => JSON.parse(fs.readFileSync(new URL("../site/data/" + file + ".json", import.meta.url)));
  const { stages } = read("curriculum-stages");
  const index = read("index");
  const done = new Set(index.map(u => u.id));
  assert.equal(milestones(stages, { index, done }).next, undefined);
  done.delete("u021");
  const { current, next } = milestones(stages, { index, done });
  assert.deepEqual([current.id, current.current.left, next.id], ["s2", 1, "u021"]);
  const prog = new Map([["u000", { done: true }], ["u001", { done: true, inferred: true, known: 20 }],
    ["u002", { done: true, passed: true, known: 1 }]]);
  const [n5] = examProgress({ index, prog });
  assert.deepEqual([n5.known, n5.covered, n5.passed, n5.grammar], [21, 2, 1, 81]);
});

test("前九篇十八个故事，144 步都有线索并覆盖每课", () => {
  const read = file => JSON.parse(fs.readFileSync(new URL("../site/data/" + file + ".json", import.meta.url)));
  const kana = read("units/u000");
  assert.deepEqual(kana.drills.filter(d => d.type === "order").map(d => d.answer), ["えき", "バス", "トイレ", "ホテル"]);
  const chapters = read("challenges").slice(0, 9);
  assert.deepEqual(chapters.map(c => c.chapterId), ["c01", "c02", "c03", "c04", "c05", "c06", "c07", "c08", "c09"]);
  const covered = new Set();
  for (const chapter of chapters) {
    assert.notEqual(chapter.mission, chapter.alternate.title);
    const [first, last] = chapter.unitRange;
    for (const { brief, drills } of [chapter, chapter.alternate]) {
      assert.ok(brief && drills.length === 8);
      assert.equal(drills.filter(d => d.type === "listen").length, 2);
      assert.deepEqual(drills.slice(-2).map(d => d.type), ["order", "zh2ja"]);
      for (const d of drills) {
        assert.ok(d.place && d.reviewTitle && (d.type === "listen" ? d.text && d.hint : d.clue));
        assert.ok(d.unitId >= first && d.unitId <= last);
        covered.add(d.unitId);
        if (d.related) {
          assert.ok(d.related.unitId >= first && d.related.unitId <= last);
          assert.equal(d.related.reviewTitle, read("units/" + d.related.unitId).lesson.title);
          covered.add(d.related.unitId);
        }
        if (d.options) {
          assert.ok(d.why && d.options.includes(d.answer));
          assert.equal(new Set(d.options).size, 3);
        }
      }
    }
  }
  assert.equal(covered.size, 136);
});

test("26 篇御朱印通关挑战覆盖全篇章且题组规范，目标路线统计准确", async () => {
  const { milestones, goalSummary } = await import("../site/assets/domain/curriculum.js");
  const read = file => JSON.parse(fs.readFileSync(new URL("../site/data/" + file + ".json", import.meta.url)));
  const { stages } = read("curriculum-stages");
  const challenges = read("challenges");
  const index = read("index");
  assert.equal(challenges.length, 26);
  assert.equal(new Set(challenges.map(c => c.stamp)).size, 26);
  for (const ch of challenges) {
    assert.ok(ch.drills.length >= 6 && ch.drills.length <= 8, ch.chapterId);
    for (const d of ch.drills) {
      if (d.options) {
        assert.ok(d.options.includes(d.answer) && d.options.length >= 2, ch.chapterId);
        assert.equal(new Set(d.options).size, d.options.length, ch.chapterId);
      }
    }
  }
  const done = new Set(index.slice(0, 10).map(u => u.id));
  const passed = new Map([["c01", { passed: true, best: 88, attempts: 1, lastScore: 88, stampedAt: "2026-12-21T00:00:00.000Z" }]]);
  const { groups, stampedTotal } = milestones(stages, { index, done, challenges: passed });
  assert.equal(stampedTotal, 1);
  const travel = goalSummary(groups, "travel");
  assert.equal(travel.endStage.id, "s2");
  assert.equal(travel.total, 42);
  assert.equal(travel.finished, 10);
  assert.equal(travel.stamped, 1);
  assert.equal(travel.totalStamps, 4);
});
