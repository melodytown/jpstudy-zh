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
    units: [{ id: "u001", level: "N5", stage: 1, index: 1, newWordIds: ["w1"], grammar: ["wa"],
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
