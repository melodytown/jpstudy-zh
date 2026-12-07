// test-drills.mjs —— 干扰项质量自检：语料兜底按迷惑度排序；生成器产最小对立体
import assert from "node:assert";
import { confuseScore, pickDistractors, generateDistractors, meaningKey } from "./lib/drills.mjs";

// —— 语料兜底：像的排前、不像的排后，且确定性 ——
const ans = { ja: "彼女は先生です。", zh: "她是女教师。" };
const near = { ja: "彼女は学生です。", zh: "她是女学生。" };     // 同主语同句式，换一个词
const mid = { ja: "彼女は日本人です。", zh: "她是日本人。" };
const far = { ja: "今日は月曜日です。", zh: "今天是星期一。" };

assert.ok(confuseScore(ans, near) > confuseScore(ans, mid), "near 应比 mid 更像");
assert.ok(confuseScore(ans, mid) > confuseScore(ans, far), "mid 应比 far 更像");
assert.deepStrictEqual(pickDistractors(ans, [far, mid, near], 2), [near, mid]);

// 并列保持输入顺序（确定性）：火曜/水曜 两选项相似度完全相同
const t2 = { ja: "今日は火曜日です。", zh: "今天是星期二。" };
const t3 = { ja: "今日は水曜日です。", zh: "今天是星期三。" };
assert.strictEqual(confuseScore(t2, { ja: "今日は月曜日です。", zh: "今天是星期一。" }),
  confuseScore(t3, { ja: "今日は月曜日です。", zh: "今天是星期一。" }));
assert.deepStrictEqual(pickDistractors({ ja: "今日は月曜日です。", zh: "今天是星期一。" }, [t2, t3], 2), [t2, t3]);

// —— 生成器：换词最小对立体 → 否定 → 人称翻转 ——
const heads = [{ zh: "老师，教师", pos: { raw: "名" }, freqRank: 100, w: "先生" }];
const byCls = new Map([["n", [
  { zh: "学生", pos: { raw: "名" }, freqRank: 50, w: "学生" },   // 共汉字「生」→ 可换
  { zh: "一瞬间", pos: { raw: "名" }, freqRank: 20, w: "瞬間" }, // 无共字 → 荒谬替换，必须滤掉
  { zh: "大きい", pos: { raw: "形1" }, freqRank: 10, w: "大きい" }, // 异类词，不得入选
]]]);
assert.deepStrictEqual(
  generateDistractors(ans, heads, byCls, 3),
  ["她是女学生。", "她不是女教师。", "他是女教师。"],
);

// 不含答案、无重复、换词后句长不变（最小对立体）、确定性、荒谬替换被滤
const gen = generateDistractors(ans, heads, byCls, 4);
assert.strictEqual(new Set(gen.map(meaningKey)).size, gen.length, "生成项不得重复");
assert.ok(!gen.some((zh) => meaningKey(zh) === meaningKey(ans.zh)), "不得含答案");
assert.strictEqual([...gen[0]].length, [...ans.zh].length, "换词项句长必须不变");
assert.deepStrictEqual(gen, generateDistractors(ans, heads, byCls, 4), "生成必须确定性");
assert.ok(!gen.some((zh) => zh.includes("一瞬间")), "无语义关联的替换必须滤掉");
assert.deepStrictEqual(gen, ["她是女学生。", "她不是女教师。", "他是女教师。"]);

// 否定翻转（简体）：有→没有；人称翻转：她↔他
assert.deepStrictEqual(
  generateDistractors({ ja: "彼は時間があります。", zh: "他有时间。" }, [], new Map(), 3),
  ["他没有时间。", "她有时间。"],
);
// 繁体句否定正确（「沒有」不得再否定成「還沒没有」）
assert.deepStrictEqual(
  generateDistractors({ ja: "彼女はまだ読んでいません。", zh: "她還沒有讀報紙。" }, [], new Map(), 3),
  ["她還沒有讀報紙。".replace("她", "他")], // 只有人称翻转，否定被「沒有」挡住
);
// 疑问句不否定（「下一个是谁？」不得变成「下一个不是谁？」）
assert.deepStrictEqual(
  generateDistractors({ ja: "次は誰ですか。", zh: "下一个是谁？" }, [], new Map(), 3),
  [],
);
// 「其他」不动
assert.deepStrictEqual(generateDistractors({ ja: "他の人", zh: "其他人。" }, [], new Map(), 3), []);

// 同义词不能互为选项（双亲↔父母 同义，两个都对 = 题目失效）
const revenge = { ja: "親のために復讐する。", zh: "为父母报仇" };
const hParents = [{ zh: "父母", pos: { raw: "名" }, freqRank: 500, w: "両親" }];
const byCls2 = new Map([["n", [
  { zh: "双亲，父母", pos: { raw: "名" }, freqRank: 300, w: "二親" }, // 同义词，必须滤掉
  { zh: "母亲", pos: { raw: "名" }, freqRank: 100, w: "母親" },     // 共字近词，可入选
]]]);
const gen2 = generateDistractors(revenge, hParents, byCls2, 3);
assert.ok(!gen2.some((zh) => zh.includes("双亲")), "同义词不得互为选项");
assert.ok(gen2.some((zh) => zh.includes("母亲")), "非同义近词仍可入选");

console.log("✓ drills: 语料兜底按迷惑度排序 + 生成器最小对立体，确定性");
