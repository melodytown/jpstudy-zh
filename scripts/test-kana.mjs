// test-kana.mjs —— 五十音构建自检：罗马字 = 行辅音 + 段元音（修「整行标成 ki」类回归）
import assert from "node:assert";
import { buildKana, buildKanaUnit } from "./lib/kana.mjs";

const kana = buildKana();
const byHira = new Map(kana.map((k) => [k.hira, k]));
const roma = (h) => byHira.get(h)?.roma;

// 清音逐行对拍（行定辅音、段定元音）
const EXPECT = {
  あ: "a", い: "i", う: "u", え: "e", お: "o",
  か: "ka", き: "ki", く: "ku", け: "ke", こ: "ko",
  さ: "sa", し: "shi", す: "su", せ: "se", そ: "so",
  た: "ta", ち: "chi", つ: "tsu", て: "te", と: "to",
  な: "na", に: "ni", ぬ: "nu", ね: "ne", の: "no",
  は: "ha", ひ: "hi", ふ: "fu", へ: "he", ほ: "ho",
  ま: "ma", み: "mi", む: "mu", め: "me", も: "mo",
  や: "ya", ゆ: "yu", よ: "yo",
  ら: "ra", り: "ri", る: "ru", れ: "re", ろ: "ro",
  わ: "wa", を: "wo", ん: "n",
  が: "ga", じ: "ji", ぢ: "ji", づ: "zu", で: "de",
  ぱ: "pa", ぷ: "pu",
  きゃ: "kya", しゃ: "sha", ちゃ: "cha", じゃ: "ja", びょ: "byo",
};
for (const [h, r] of Object.entries(EXPECT)) assert.strictEqual(roma(h), r, `${h} 应为 ${r}`);

// 数量与片假名
assert.strictEqual(kana.filter((k) => k.group === "清音").length, 46);
assert.strictEqual(kana.filter((k) => k.group === "濁音").length, 20);
assert.strictEqual(kana.filter((k) => k.group === "半濁音").length, 5);
assert.strictEqual(kana.filter((k) => k.group === "拗音").length, 33);
assert.strictEqual(byHira.get("きゃ").kata, "キャ");

// u000 课程：每题结构完整、选项含正确答案、乱序不撞原序
const unit = buildKanaUnit(kana, (s) => s, (seed, a) => [...a].reverse());
assert.strictEqual(unit.kind, "kana");
assert.ok(unit.goals.length >= 3 && unit.tips.length >= 3);
for (const d of unit.drills) {
  if (d.options) {
    assert.strictEqual(d.options.length, 4, `${d.type} 选项应 4 个`);
    assert.ok(d.options.includes(d.answer), `${d.type} 选项缺正确答案`);
    assert.strictEqual(new Set(d.options).size, 4, `${d.type} 选项重复`);
  }
  if (d.type === "order") assert.notStrictEqual(d.words.join(""), d.answer, "拼读题不能按原序");
}
// 行/段 查表覆盖（防「key 少拼一段导致全表空格」回归）
{
  const map = new Map(kana.map((k) => [`${k.group}|${k.gyo}|${k.dan}`, k]));
  const gyos = { 清音: ["あ", "か", "さ", "た", "な", "は", "ま", "や", "ら", "わ"], 濁音: ["が", "ざ", "だ", "ば"], 半濁音: ["ぱ"], 拗音: ["き", "し", "ち", "に", "ひ", "み", "り", "ぎ", "じ", "び", "ぴ"] };
  const cols = { 清音: ["あ", "い", "う", "え", "お"], 濁音: ["あ", "い", "う", "え", "お"], 半濁音: ["あ", "い", "う", "え", "お"], 拗音: ["ゃ", "ゅ", "ょ"] };
  const legalVoid = (g, gy, d) => g === "清音" && ((gy === "や" && (d === "い" || d === "え")) || (gy === "わ" && d !== "あ" && d !== "お"));
  for (const [g, gs] of Object.entries(gyos)) for (const gy of gs) for (const d of cols[g]) {
    const found = map.get(`${g}|${gy}|${d}`);
    assert.ok(found || legalVoid(g, gy, d), `查表 miss: ${g}|${gy}|${d}`);
    if (found) assert.strictEqual(found.hira.length >= 1, true);
  }
}
console.log("✓ kana: 罗马字/数量/u000 题组/查表覆盖 全部正确");
