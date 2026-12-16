import { conjugate, toSurface } from "./conjugate.mjs";
import { completeRuby as fixRuby } from "./furigana.mjs";
import { generateDistractors } from "./drills.mjs";

// 确定性打乱（FNV-1a 种子 + LCG）：同输入必然同输出（architecture.md「阶段串接」不变量），
// 以题面内容为种子，重跑 data:site 不产生 diff。
export function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
export function shuffleWith(seed, items) {
  const a = [...items];
  let s = (seed >>> 0) || 1;
  for (let i = a.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    // 用高位线性映射取 j，避免 `s % n` 的低位取模偏差把正确答案挤向选项首位
    const j = Math.floor((s / 4294967296) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- 操练题 ----------
const FORM_ASK = [
  ["plain_polite", "ます形"],
  ["te_form", "て形"],
  ["past", "た形"],
  ["plain_neg", "ない形"],
  ["potential", "可能形"],
  ["passive", "受身形"],
  ["causative", "使役形"],
  ["volitional", "意志形"],
  ["provisional", "仮定形（〜ば）"],
];
const PARTICLES = new Set(["は", "が", "を", "に", "で", "と", "も", "の", "へ", "や", "から", "まで", "より"]);


export function buildDrills(unit, ws, byId, segment) {
  const drills = [];

  // 1) 活用题
  let n = 0;
  for (const w of ws) {
    if (n >= 5) break;
    if (!w.pos?.isVerb && w.pos?.adj !== "i") continue;
    const group = w.pos.isVerb ? (w.pos.verbGroup === 1 ? "g5" : w.pos.verbGroup === 2 ? "g1" : "vs") : "adji";
    const forms = conjugate(w.r, group);
    const options = FORM_ASK.filter(([k]) => forms[k]?.length);
    if (!options.length) continue;
    const [key, label] = options[(unit.index + n) % options.length];
    const reading = forms[key][0];
    const surface = toSurface(w.w, w.r, reading) ?? reading;
    drills.push({ type: "conjugate", prompt: w.w, reading: w.r, ask: label, answer: surface, hint: reading, pos: w.pos.raw });
    n++;
  }

  // 2) 助词填空题（只用本课及以前的句子，保证认识每个词）
  let m = 0;
  for (const s of unit.sentences) {
    if (m >= 4) break;
    const toks = segment(s.ja);
    const idx = toks.findIndex((t) => t.kind === "func" && PARTICLES.has(t.s));
    if (idx < 0) continue;
    const target = toks[idx].s;
    let pos = 0;
    for (let i = 0; i < idx; i++) pos += toks[i].s.length;
    const blanked = s.ja.slice(0, pos) + "（　）" + s.ja.slice(pos + target.length);
    const seed = hashSeed(`${unit.id}|${s.ja}`);
    const pool = shuffleWith(seed, [...PARTICLES].filter((p) => p !== target)).slice(0, 3);
    drills.push({
      type: "particle",
      sentence: blanked,
      ruby: fixRuby(s.ruby, s.ja),
      options: shuffleWith(seed ^ 0x9e3779b9, [target, ...pool]),
      answer: target,
      zh: s.zh,
    });
    m++;
  }

  // 3) 中译日（自评）
  for (const s of unit.sentences.slice(0, 4)) {
    drills.push({ type: "zh2ja", zh: s.zh, ja: s.ja, ruby: fixRuby(s.ruby, s.ja) });
  }

  // 4) 排序题：把打乱的词排回句子（只选切词能完整还原的短句）
  let p = 0;
  for (const s of unit.sentences) {
    if (p >= 2) break;
    const toks = segment(s.ja).map((t) => t.s);
    if (toks.length < 3 || toks.length > 7 || new Set(toks).size < 3) continue;
    if (toks.join("") !== s.ja) continue; // 切词必须无损还原，否则跳过
    const seed = hashSeed(`order|${unit.id}|${s.ja}`);
    let words = shuffleWith(seed, toks);
    if (words.join("") === s.ja) words = [...toks.slice(1), toks[0]]; // 打乱撞原序就强制轮转，避免送分题
    drills.push({
      type: "order",
      zh: s.zh,
      ruby: fixRuby(s.ruby, s.ja),
      words,
      answer: s.ja,
    });
    p++;
  }

  // 5) 配对题：本课新词 ↔ 中文义
  {
    const seed = hashSeed(`match|${unit.id}`);
    const pairs = shuffleWith(seed, ws.filter((w) => w.zh && w.w)).slice(0, 5).map((w) => [w.w, w.zh]);
    if (pairs.length >= 3) drills.push({ type: "match", pairs });
  }

  // 6) 听力题：听 TTS 选中文义（干扰项 = 生成标准下的最小对立体，必须听清全句才能排除）
  let q = 0;
  for (const s of unit.sentences) {
    if (q >= 2) break;
    if (!s.ja || s.ja.length > 30 || !s.zh) continue;
    const seed = hashSeed(`listen|${unit.id}|${s.ja}`);
    // 关系混淆/性别替换/同类词槽位替换（生成标准见 lib/drills.mjs）；凑不满 3 个干扰项就不出题
    const heads = (s.wordIds ?? []).map((id) => byId.get(id)).filter(Boolean);
    const distract = generateDistractors({ ja: s.ja, zh: s.zh }, heads, 3);
    if (distract.length < 3) continue;
    drills.push({
      type: "listen",
      text: s.ja,
      ruby: fixRuby(s.ruby, s.ja),
      options: shuffleWith(seed ^ 0x9e3779b9, [s.zh, ...distract]),
      answer: s.zh,
    });
    q++;
  }

  // 7) 跟读题：拿一句本课短句跟读（浏览器语音识别，不支持时自评）
  {
    const cands = unit.sentences.filter((s) => s.ja && s.ja.length >= 4 && s.ja.length <= 24);
    if (cands.length) {
      const s = shuffleWith(hashSeed(`speak|${unit.id}`), cands)[0];
      drills.push({ type: "speak", text: s.ja, ruby: fixRuby(s.ruby, s.ja), zh: s.zh });
    }
  }
  return drills;
}
