// test-phrases.mjs —— 短语手册注音自检：
// 1) 注音还原必须与原文逐字一致（不能丢字/改字）；
// 2) 含汉字就必须有注音，且每个汉字都在注音段里（临时抱佛脚不能有念不出的字）；
// 3) 读音只用假名（+ 长音/中点）。
import assert from "node:assert";
import fs from "node:fs";

const { phraseCats } = JSON.parse(fs.readFileSync(new URL("../content/phrases.json", import.meta.url), "utf8"));
const HAN = /\p{Script=Han}/u;
const READING = /^[぀-ゟ゠-ヿー・]+$/;
const strip = (s) => s.replace(/\{([^|{}]+)\|[^}]*\}/g, "$1");

let n = 0;
const check = (item, label) => {
  n++;
  const { ja, furigana } = item;
  assert.ok(ja, `${label} 缺 ja`);
  if (!furigana) {
    assert.ok(!HAN.test(ja), `含汉字必须有注音：${label}「${ja}」`);
    return;
  }
  assert.strictEqual(strip(furigana), ja, `注音还原与原文不一致：${label}「${ja}」`);
  assert.ok(!HAN.test(furigana.replace(/\{[^}]*\}/g, "")), `有汉字漏注音：${label}「${ja}」`);
  for (const [, base, reading] of furigana.matchAll(/\{([^|{}]+)\|([^}]+)\}/g)) {
    assert.ok(base && reading, `空注音段：${label}「${ja}」`);
    assert.ok(READING.test(reading), `读音须为假名：${label}「${base}|${reading}」`);
  }
};

for (const cat of phraseCats) {
  check(cat, `分类 ${cat.title}`);
  for (const it of cat.items) check(it, cat.title);
}
console.log(`✓ phrases: ${n} 条注音自检通过`);
