// kana.mjs —— 五十音数据构建 + u000（五十音入门课）课程内容
// 坐标规则：行 = 辅音、段 = 元音，罗马字 = 行辅音 + 段元音（个别假名走 ROMAJI_FIX）。
// 之前的 bug：按假名查元音表（只有あいうえお），其余全部退化成「辅音+i」。
// 打乱是确定性的：种子函数由调用方注入（沿用 08-site 的 hashSeed/shuffleWith）。

const DANS = ["あ", "い", "う", "え", "お"];
const VOWEL = ["a", "i", "u", "e", "o"];
const ROMAJI_FIX = {
  し: "shi", ち: "chi", つ: "tsu", ふ: "fu",
  じ: "ji", ぢ: "ji", づ: "zu", を: "wo", ん: "n",
};
// [行名, 行辅音, [[段, 假名]…]]：や行只占 あ/う/お 段、わ行只占 あ/お 段
const GYO = [
  ["あ", "", [["あ", "あ"], ["い", "い"], ["う", "う"], ["え", "え"], ["お", "お"]]],
  ["か", "k", [["あ", "か"], ["い", "き"], ["う", "く"], ["え", "け"], ["お", "こ"]]],
  ["さ", "s", [["あ", "さ"], ["い", "し"], ["う", "す"], ["え", "せ"], ["お", "そ"]]],
  ["た", "t", [["あ", "た"], ["い", "ち"], ["う", "つ"], ["え", "て"], ["お", "と"]]],
  ["な", "n", [["あ", "な"], ["い", "に"], ["う", "ぬ"], ["え", "ね"], ["お", "の"]]],
  ["は", "h", [["あ", "は"], ["い", "ひ"], ["う", "ふ"], ["え", "へ"], ["お", "ほ"]]],
  ["ま", "m", [["あ", "ま"], ["い", "み"], ["う", "む"], ["え", "め"], ["お", "も"]]],
  ["や", "y", [["あ", "や"], ["う", "ゆ"], ["お", "よ"]]],
  ["ら", "r", [["あ", "ら"], ["い", "り"], ["う", "る"], ["え", "れ"], ["お", "ろ"]]],
  ["わ", "w", [["あ", "わ"], ["お", "を"]]],
];
// 浊音/半浊音 = 基础行假名 + 浊点/半浊点（字符码 +1 / +2），行名随之换字
const DAKU_CONS = { か: "g", さ: "z", た: "d", は: "b" };
const DAKU_ROW = { か: "が", さ: "ざ", た: "だ", は: "ば" };
const HAN_CONS = { は: "p" };
const HAN_ROW = { は: "ぱ" };
// 拗音：行辅音双写 + 小写ゃゅょ（じ行读 j）
const YOUON = [
  ["き", "ky"], ["し", "sh"], ["ち", "ch"], ["に", "ny"], ["ひ", "hy"], ["み", "my"], ["り", "ry"],
  ["ぎ", "gy"], ["じ", "j"], ["び", "by"], ["ぴ", "py"],
];
const SMALL = { ゃ: "a", ゅ: "u", ょ: "o" };

const toKata = (s) => s.replace(/[\u3041-\u3096]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
const voiced = (ch) => String.fromCharCode(ch.charCodeAt(0) + 1);
const semiVoiced = (ch) => String.fromCharCode(ch.charCodeAt(0) + 2);

/** 全部假名：{ group, hira, kata, roma, gyo, dan }，gyo/dan 是行/段坐标 */
export function buildKana() {
  const kana = [];
  const push = (group, hira, gyo, dan, cons) => kana.push({
    group, hira, kata: toKata(hira), gyo, dan,
    roma: ROMAJI_FIX[hira] ?? cons + VOWEL[DANS.indexOf(dan)],
  });

  for (const [gyo, cons, cells] of GYO) {
    for (const [dan, ch] of cells) push("清音", ch, gyo, dan, cons);
    if (DAKU_CONS[gyo]) {
      for (const [dan, ch] of cells) push("濁音", voiced(ch), DAKU_ROW[gyo], dan, DAKU_CONS[gyo]);
    }
    if (HAN_CONS[gyo]) {
      for (const [dan, ch] of cells) push("半濁音", semiVoiced(ch), HAN_ROW[gyo], dan, HAN_CONS[gyo]);
    }
  }
  push("清音", "ん", "ん", "", ""); // 拨音：无段，独立成音节

  for (const [base, cons] of YOUON) {
    for (const [small, v] of Object.entries(SMALL)) {
      const hira = base + small;
      kana.push({ group: "拗音", hira, kata: toKata(hira), roma: cons + v, gyo: base, dan: small });
    }
  }
  return kana;
}

/** u000 课程内容：学习目标 + 发音要点 + 认读练习题（确定性打乱） */
export function buildKanaUnit(kana, hashSeed, shuffleWith) {
  const pick = (arr, n, seed) => shuffleWith(hashSeed(seed), arr).slice(0, n);
  const siblings = (k) => kana.filter((x) => x.group === k.group && x.gyo === k.gyo && x.hira !== k.hira);
  // 干扰项：优先同行（元音相同最难区分），不够时从同组补齐（や行/わ行 同行假名少）
  const wrongOnes = (k, key, n, seed) => {
    const uniq = (xs) => [...new Set(xs)].filter((v) => v !== k[key]);
    const got = pick(uniq(siblings(k).map((x) => x[key])), n, seed);
    if (got.length < n) {
      const far = uniq(kana.filter((x) => x.group === k.group).map((x) => x[key])).filter((v) => !got.includes(v));
      got.push(...pick(far, n - got.length, `${seed}|far`));
    }
    return got;
  };
  const drills = [];

  // 1) 听发音 → 选平假名（干扰项取同行假名）
  for (const k of pick(kana.filter((x) => x.group === "清音" && x.hira !== "ん"), 8, "u000|l2h")) {
    const wrong = wrongOnes(k, "hira", 3, `u000|l2h|${k.hira}`);
    drills.push({
      type: "listen", typeLabel: "听音选平假名", label: "发音",
      hint: "听一遍假名发音，选出对应的平假名（可重复播放）",
      text: k.hira, answer: k.hira,
      options: shuffleWith(hashSeed(`u000|l2h|opt|${k.hira}`), [k.hira, ...wrong]),
    });
  }

  // 2) 听发音 → 选片假名（干扰项取同行假名）
  for (const k of pick(kana.filter((x) => x.group === "清音" && x.hira !== "ん"), 8, "u000|l2k")) {
    const wrong = wrongOnes(k, "kata", 3, `u000|l2k|${k.hira}`);
    drills.push({
      type: "listen", typeLabel: "听音选片假名", label: "发音",
      hint: "听一遍假名发音，选出对应的片假名（可重复播放）",
      text: k.hira, answer: k.kata,
      options: shuffleWith(hashSeed(`u000|l2k|opt|${k.hira}`), [k.kata, ...wrong]),
    });
  }

  // 3) 平片对照配对
  for (const [i, seed] of [[0, "u000|m1"], [1, "u000|m2"]]) {
    drills.push({
      type: "match", hint: "把左边的平假名和右边的片假名连起来（点左再点右），错 1 个也算对",
      pairs: pick(kana.filter((x) => x.group === "清音" && x.hira !== "ん"), 6, seed).map((x) => [x.hira, x.kata]),
    });
  }

  // 4) 音节拼读：点假名块拼成音节词（乱序撞原序就强制轮转，避免送分题）
  const SPELL = [["え", "き"], ["バ", "ス"], ["ト", "イ", "レ"], ["ホ", "テ", "ル"]];
  const WORD = { えき: "eki（车站）", バス: "basu（公交车）", トイレ: "toire（洗手间）", ホテル: "hoteru（酒店）" };
  SPELL.forEach((chars, i) => {
    const answer = chars.join("");
    let words = shuffleWith(hashSeed(`u000|sp|${i}`), chars);
    if (words.join("") === answer) words = [...words.slice(1), words[0]];
    drills.push({
      type: "order", hint: "点假名块按顺序拼出音节词，点句中的假名可以退回",
      zh: WORD[answer], answer, words,
    });
  });

  return {
    id: "u000", index: 0, level: "N5", stage: 1, kind: "kana",
    title: "从假名读到站牌",
    caption: "到站了 · 先按拍子读",
    signs: [["←", "バス", "ばす", "公交车"], ["↑", "トイレ", "といれ", "洗手间"], ["→", "ホテル", "ほてる", "酒店"]],
    goals: [
      { t: "清音 46 字", d: "あ〜ん，按行/段表掌握发音坐标（か行 = k + あ段〜お段）" },
      { t: "濁音・半濁音 25 字", d: "が/ざ/だ/ば 行与 ぱ 行，理解「两点/一圈 = 变音」" },
      { t: "拗音 33 个", d: "きゃ・しゃ・ちゃ… 小写ゃゅょ 组合发音" },
      { t: "在站牌上认片假名", d: "ば・す → バ・ス，と・い・れ → ト・イ・レ，ほ・て・る → ホ・テ・ル。每个圆点隔开一拍。" },
    ],
    tips: [
      { ic: "あ", t: "元音 a・i・u・e・o", d: "所有假名 = 辅音 + 元音，行定辅音、段定元音（这就是行/段表的意义）" },
      { ic: "っ", t: "易错对照", d: "し(shi)≠si、ち(chi)≠ti、つ(tsu)≠tu、ふ(fu)≠hu；じ/ぢ 同音 ji、ず/づ 同音 zu" },
      { ic: "ん", t: "拨音 ん", d: "独立成音节，不与后字拼读" },
    ],
    words: [], sentences: [], grammar: [],
    drills,
  };
}
