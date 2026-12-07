// test-drills.mjs —— 干扰项生成自检：三条生成标准 + 边界/繁简/歧义防护
import assert from "node:assert";
import { generateDistractors, meaningKey } from "./lib/drills.mjs";

const gen = (zh, heads = []) => generateDistractors({ zh }, heads, 3);

// —— 标准 2/3：关系混淆（主体转移）+ 性别替换（代词跟着翻，职业不动）——
assert.deepStrictEqual(gen("她是女教师。"), [
  "她的母亲是女教师。", // 关系混淆：核心信息「女教师」不动，主体 她 → 她的母亲
  "他是男教师。",       // 性别替换：女→男、她→他，职业「教师」保留
  "她是女教授。",       // 同类词槽位替换：职业词同语义场内换，句式字数不变
]);

// —— 标准 1：同句式、字数尽量接近的同类词槽位替换 ——
assert.deepStrictEqual(gen("今天是星期一。"), ["明天是星期一。", "今天是星期二。", "昨天是星期一。"]);
assert.deepStrictEqual(gen("学习外语"), ["学习英语", "学习日语", "学习法语"]);

// 称谓换人也是关系混淆（同字数）；性别替换与槽位替换可以同场
assert.deepStrictEqual(gen("姐姐是大学生"), ["哥哥是大学生", "姐姐是高中生", "妹妹是大学生"]);

// 不含答案、无重复、确定性
for (const zh of ["他是医生。", "今天是星期一。", "为父母报仇", "需要几天？"]) {
  const g = gen(zh);
  assert.strictEqual(new Set(g.map(meaningKey)).size, g.length, "生成项不得重复");
  assert.ok(!g.some((x) => meaningKey(x) === meaningKey(zh)), "不得含答案");
  assert.deepStrictEqual(g, gen(zh), "生成必须确定性");
}

// —— 替换不得切进词内部（否则出「到欧日本家旅行」式垃圾）——
assert.deepStrictEqual(gen("到欧美国家旅行", [{ zh: "欧美" }, { zh: "国家" }]), [], "「美国」埋在「欧美国家」里");
assert.deepStrictEqual(gen("热腾腾的现炸可乐饼", [{ zh: "炸肉饼，可乐饼" }]), [], "「可乐」埋在「可乐饼」里");
assert.ok(!gen("暴风雨天气导致船只难以航行", [{ zh: "风雨，暴风雨" }, { zh: "天气" }])
  .some((x) => /暴风[晴雪阴]天/.test(x)), "「雨天」不得跨在「暴风雨|天气」边界上");
// 粘着后缀：「上班」+族、「咖啡」+壶 是构词语素，换入后必不成词
assert.ok(!gen("我的丈夫是上班族").some((x) => /回家族|上学族/.test(x)), "「上班族」不得拆出「上班」来换");
assert.deepStrictEqual(gen("咖啡壶"), [], "「咖啡壶」不得拆出「咖啡」来换");

// —— 主体转移的适用边界：代词只是定语/同位时不动（我们老师、你们家、我妈妈、我行我素）——
for (const zh of ["我们老师不仅说英语，还说法语。", "你们家有几口人？", "我妈妈每天洗衣服。"]) {
  assert.ok(!gen(zh).some((x) => x.includes("的")), `不得主体转移：${zh}`);
}
assert.deepStrictEqual(gen("我行我素"), []);

// —— 性别替换禁区：「其他」「男女」「处女」里的字是词内语素，不翻 ——
assert.ok(!gen("除了乘船，就沒有其他方法可以到達那個島了。").some((x) => x.includes("其她")));
assert.deepStrictEqual(gen("男女平等"), []);
assert.ok(!gen("处女作，出道作品").some((x) => x.includes("处男")));

// —— 繁体句：命中不漏、替换串折回繁体，不混入简体 ——
assert.deepStrictEqual(gen("我還沒有讀今天的報紙。"), [
  "我的母親還沒有讀今天的報紙。",
  "我還沒有讀明天的報紙。",
  "我的姐姐還沒有讀今天的報紙。",
]);
assert.deepStrictEqual(gen("她還沒有讀報紙。"), [
  "她的母親還沒有讀報紙。",
  "他還沒有讀報紙。",
  "她還沒有讀雜誌。",
]);

// —— 否定翻转补位（疑问句不否定；繁体「沒有」不再误否定）——
assert.deepStrictEqual(gen("下一个是谁？"), []);

// —— 同义词不得互为选项（两个都对 = 题目失效）——
const wide = (zh) => generateDistractors({ zh }, [], 8);
assert.ok(wide("他有时间。").includes("他没有时间。"), "有→没有 补位");
assert.ok(!wide("我妈妈每天洗衣服。").includes("我母亲每天洗衣服。"), "妈妈↔母亲 不得互换");
assert.ok(!wide("我母亲每天洗衣服。").includes("我妈妈每天洗衣服。"), "母亲↔妈妈 不得互换");
assert.ok(wide("学习外语").includes("学习汉语") && !wide("学习外语").includes("学习中文"), "汉语↔中文 不得同组");

console.log("✓ drills: 三条生成标准 + 词内语素/繁简/歧义防护");
