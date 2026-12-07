// test-furigana.mjs —— 注音切分自检：ruby 段拼接必须无损还原纯文本（前端按 ruby 渲染，缺段=丢字）
import assert from "node:assert";
import { parseFurigana, completeRuby } from "./lib/furigana.mjs";

// parseFurigana：有注音/无注音片段都要入 ruby
for (const [src, plain] of [
  ["女性[じょせい]パイロット", "女性パイロット"],
  ["麻[マー]婆[ボー]茄子[なす]", "麻婆茄子"],
  ["お茶[おちゃ]を飲[の]む。", "お茶を飲む。"],
  ["<b>女性[じょせい]</b>パイロット", "女性パイロット"],
]) {
  const fy = parseFurigana(src);
  assert.strictEqual(fy.plain, plain, `plain: ${src}`);
  assert.strictEqual(fy.ruby.map(([b]) => b).join(""), plain, `ruby 覆盖: ${src}`);
}

// completeRuby：老数据缺段要补齐、对不齐时退化为整句兜底
assert.deepStrictEqual(
  completeRuby([["女性", "じょせい"]], "女性パイロット"),
  [["女性", "じょせい"], ["パイロット", null]],
);
assert.deepStrictEqual(completeRuby([], "ベテランのパイロット"), [["ベテランのパイロット", null]]);
assert.deepStrictEqual(completeRuby([["x", "y"]], "あい"), [["あい", null]]); // 对不齐 → 兜底
// 任何输入下拼接都必须还原整句
for (const [ruby, text] of [
  [[["姉", "あね"], ["大学生", "だいがくせい"]], "姉は大学生です"],
  [[["答", "こた"], ["丸", "まる"]], "答えに丸をつける"],
  [[["今日", "きょう"], ["は", null], ["月曜日", "げつようび"], ["。", null]], "今日は月曜日。"],
]) {
  assert.strictEqual(completeRuby(ruby, text).map(([b]) => b).join(""), text);
}

console.log("✓ furigana: ruby 无损覆盖全文");
