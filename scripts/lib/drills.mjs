// drills.mjs —— 练习题共用逻辑：听力四选一的干扰项选择
// 干扰项要「像」：与正确句共享词/字越多，越不能靠听懂一个词就排除。
// 相似度 = 中文/日文二元组（bigram）重合数——纯字符串计算，确定性、无依赖。

const bigrams = (s) => {
  const out = new Set();
  const cs = [...(s ?? "")].filter((c) => !/\s/.test(c));
  for (let i = 0; i + 1 < cs.length; i++) out.add(cs[i] + cs[i + 1]);
  return out;
};

// 字符串池大时 bigram 会被反复算：按串缓存
const bgCache = new Map();
const bg = (s) => {
  let b = bgCache.get(s);
  if (!b) { b = bigrams(s); bgCache.set(s, b); }
  return b;
};

const overlap = (a, b) => {
  let n = 0;
  for (const g of a) if (b.has(g)) n++;
  return n;
};

/** 同义 key：去标点/空白，防止「她是日本人。」vs「她是日本人！」 互为选项（歧义题） */
export const meaningKey = (zh) => [...(zh ?? "")].filter((c) => /[\p{L}\p{N}]/u.test(c)).join("");

/** 相似度：中文 ×2（中文义是选项本体）+ 日文 ×1 */
export function confuseScore(a, b) {
  return overlap(bg(a.zh), bg(b.zh)) * 2 + overlap(bg(a.ja), bg(b.ja));
}

// —— 生成式干扰项：最小对立体（只差一个要素，必须听清全句） ——

const GLOSS_SPLIT = /[；;，,、]/;
const stripParen = (g) => g.replace(/（[^）]*）/g, "").trim();

/** 词的中文义拆成单条释义（去括注） */
const glosses = (w) => String(w?.zh ?? "").split(GLOSS_SPLIT).map(stripParen).filter(Boolean);

/** 找到能命中句义的那条释义（最长命中优先，避免「学生」命中「大学生」内部） */
function findGloss(text, w) {
  let best = null;
  for (const g of glosses(w)) {
    const at = text.indexOf(g);
    if (at >= 0 && (!best || g.length > best.len)) best = { at, len: g.length };
  }
  return best;
}

/** 粗词性：只在同类词之间换，才不破坏句式 */
export function coarsePos(w) {
  const raw = String(w?.pos?.raw ?? w?.pos ?? "").split("・")[0];
  if (/動/.test(raw)) return "v";
  if (/形|連体/.test(raw)) return "adj";
  if (/[名代]/.test(raw)) return "n";
  return "other";
}

const isPronoun = (w) => /代/.test(String(w?.pos?.raw ?? w?.pos ?? ""));
const charLen = (s) => [...s].length;
const hash = (s) => {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};

/** 词中与目标字数相同的那条释义（换词后句长不变，才像最小对立体）；只要纯汉字（滤掉「（二」式破砕释义） */
function glossOfLength(w, len) {
  return glosses(w).find((g) => charLen(g) === len && /^\p{Script=Han}+$/u.test(g)) ?? null;
}

/**
 * 生成式干扰项（按优先级去重，最多 n 条）：
 * 1) 换词最小对立体：正确义里实义词的释义 → 同词性、同字数的常用词（教师→学生）
 * 2) 否定翻转：是→不是 / 有→没有（疑问句不否定，繁简都认）
 * 3) 人称翻转：她↔他（「其他」不动）
 * heads = 句子涉及的词；wordsByCls = 按词性分组的词表（含 freqRank/zh/pos）。
 * 全程确定性：常用词优先 + 目标句 hash 打散。
 */
export function generateDistractors(target, heads, wordsByCls, n) {
  const out = [];
  const seen = new Set([meaningKey(target.zh)]);
  const push = (zh) => {
    const k = meaningKey(zh);
    if (zh && !seen.has(k)) { seen.add(k); out.push(zh); }
  };
  const question = /[？?]|吗|嗎|呢|谁|誰|什么|什麼|哪/.test(target.zh);
  const negate = !question;
  const flipPerson = /[她他]/.test(target.zh);

  // 1) 换词最小对立体：替换点取释义命中最长的实义词。
  // 只在实义词（名/动/形）之间换：連語/副/感 等功能词（什么/那么/勉强）
  // 共字也压不住荒谬，直接不换；代词归人称翻转管。
  const subs = [];
  let best = null;
  for (const h of heads ?? []) {
    if (isPronoun(h)) continue;
    const cls = coarsePos(h);
    if (cls === "other") continue;
    const g = findGloss(target.zh, h);
    if (g && (!best || g.len > best.g.len)) best = { h, g, cls };
  }
  if (best) {
    const len = charLen(target.zh.slice(best.g.at, best.g.at + best.g.len));
    const targetGloss = target.zh.slice(best.g.at, best.g.at + best.g.len);
    // 语义相近才可换：释义共字 或 日文汉字共字（先生↔学生 共「生」）——
    // 否则出「日本→一瞬间」式荒谬替换，听都不用听就能排除
    // 同义词不能换：候选释义含目标词义 = 两个选项都对（双亲↔父母），比简单题更糟
    const hKanji = new Set([...String(best.h.w ?? "")].filter((c) => /\p{Script=Han}/u.test(c)));
    const hGlosses = glosses(best.h);
    const related = (w, rep) => {
      if (glosses(w).some((g) => g === targetGloss)) return false;
      if (hGlosses.some((g) => g === rep)) return false;
      for (const c of rep) if (targetGloss.includes(c)) return true;
      for (const c of String(w.w ?? "")) if (/\p{Script=Han}/u.test(c) && hKanji.has(c)) return true;
      return false;
    };
    const cands = (wordsByCls.get(best.cls) ?? [])
      .map((w) => ({ w, rep: glossOfLength(w, len) }))
      .filter(({ w, rep }) => rep && w.zh !== best.h.zh && !isPronoun(w) && related(w, rep));
    cands.sort((a, b) => (a.w.freqRank ?? 1e9) - (b.w.freqRank ?? 1e9)); // 常用词先
    const hot = cands.slice(0, 30);
    hot.sort((a, b) => hash(target.zh + a.w.zh) - hash(target.zh + b.w.zh)); // 目标句 hash 打散，确定性
    for (const { rep } of hot) {
      if (subs.length >= n) break; // 多生成一些，交错后由最终 slice(0, n) 截断
      subs.push(target.zh.slice(0, best.g.at) + rep + target.zh.slice(best.g.at + best.g.len));
    }
  }

  // 交错取：先一条换词 → 否定 → 人称 → 其余换词，三类都露面
  if (subs[0]) push(subs[0]);
  if (negate) {
    if (!/不是/.test(target.zh) && /是/.test(target.zh)) push(target.zh.replace(/(?<!不)是/, "不是"));
    const neg = /沒/.test(target.zh) ? "沒有" : "没有";
    if (!/(没|沒)有/.test(target.zh) && /(?<![没沒])有/.test(target.zh)) {
      push(target.zh.replace(/(?<![没沒])有/, neg));
    }
  }
  if (flipPerson) push(target.zh.replace(/(?<!其)[她他]/g, (c) => (c === "她" ? "他" : "她")));
  for (const s of subs.slice(1)) push(s);

  return out.slice(0, n);
}

/**
 * 语料兜底干扰项：按迷惑度取前 n 个（并列保持输入顺序）。
 * 池很大时全排序不划算，用插入法维护 top-n。
 */
export function pickDistractors(target, pool, n) {
  const top = [];
  for (const t of pool) {
    const score = confuseScore(target, t);
    if (top.length >= n && score <= top[top.length - 1].score) continue;
    let j = top.length;
    while (j > 0 && top[j - 1].score < score) j--;
    top.splice(j, 0, { t, score });
    if (top.length > n) top.pop();
  }
  return top.map((x) => x.t);
}
