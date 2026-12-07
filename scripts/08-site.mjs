// 08-site.mjs —— 生成纯静态站点数据（无构建工具、无依赖）
// 产物：site/data/{index.json, words-lite.json, kana.json, units/uXXX.json} + site/media/*
import fs from "node:fs";
import path from "node:path";
import { conjugate, toSurface } from "./lib/conjugate.mjs";
import { completeRuby } from "./lib/furigana.mjs";
import { buildSegmenter } from "./lib/tokenize.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const DATA = path.join(ROOT, "data");
const SITE = path.join(ROOT, "site");

const words = JSON.parse(fs.readFileSync(path.join(DATA, "words.json"), "utf8"), deBold);
const units = JSON.parse(fs.readFileSync(path.join(DATA, "units.json"), "utf8"), deBold);
const grammar = JSON.parse(fs.readFileSync(path.join(DATA, "grammar.json"), "utf8"), deBold);
// 中文讲解（人工/LLM 起草后审「接续」「反例」两栏）
const grammarZhPath = path.join(ROOT, "content/grammar-zh.json");
const grammarZh = fs.existsSync(grammarZhPath) ? JSON.parse(fs.readFileSync(grammarZhPath, "utf8")) : {};
const byId = new Map(words.map((w) => [w.id, w]));
const gById = new Map(grammar.map((g) => [g.id, g]));
const segment = buildSegmenter(words);

const OUT = path.join(SITE, "data");
// 07 只打包指定 stage 的音频；08 反过来只暴露真实存在的文件，
// 否则 N4–N1 的单元页会挂一堆点了没声音的喇叭。
const MEDIA_SRC = path.join(ROOT, "public/media");
const haveMedia = fs.existsSync(MEDIA_SRC) ? new Set(fs.readdirSync(MEDIA_SRC)) : null;
if (!haveMedia) console.warn("警告：public/media 不存在，音频字段原样保留（先跑 npm run media）");
const audioOf = (f) => (f && haveMedia && !haveMedia.has(f) ? null : f ?? null);
// ruby 段必须无损覆盖整句（前端只渲染 ruby 段，缺段=丢字）：老数据缺段按原文补齐
const fixRuby = (ruby, ja) => completeRuby(ruby, ja);
// 牌组用 <b> 标重点词，混进正文会被前端当字面文本渲染/朗读/比对——出站前统一剥掉
function deBold(k, v) { return typeof v === "string" ? v.replace(/<\/?b>/g, "") : v; }
// 确定性打乱（FNV-1a 种子 + LCG）：同输入必然同输出（architecture.md「阶段串接」不变量），
// 以题面内容为种子，重跑 data:site 不产生 diff。
function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function shuffleWith(seed, items) {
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
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, "units"), { recursive: true });

// ---------- 五十音 ----------
const V = "あいうえお";
const rows = [
  ["", "あいうえお"],
  ["k", "かきくけこ"],
  ["s", "さしすせそ"],
  ["t", "たちつてと"],
  ["n", "なにぬねの"],
  ["h", "はひふへほ"],
  ["m", "まみむめも"],
  ["y", "やゆよ"],
  ["r", "らりるれろ"],
  ["w", "わを"],
  ["n'", "ん"],
];
const ROMAJI_FIX = {
  し: "shi", ち: "chi", つ: "tsu", ふ: "fu", じ: "ji", ぢ: "ji", づ: "zu", を: "o", ん: "n",
  ゃ: "ya", ゅ: "yu", ょ: "yo",
};
const VOWEL = { あ: "a", い: "i", う: "u", え: "e", お: "o" };
function romaji(ch, cons) {
  if (ROMAJI_FIX[ch]) return ROMAJI_FIX[ch];
  const v = VOWEL[ch];
  return v ? cons + v : cons + "i";
}
const DAKU = { か: "が", き: "ぎ", く: "ぐ", け: "げ", こ: "ご", さ: "ざ", し: "じ", す: "ず", せ: "ぜ", そ: "ぞ", た: "だ", ち: "ぢ", つ: "づ", て: "で", と: "ど", は: "ば", ひ: "び", ふ: "ぶ", へ: "べ", ほ: "ぼ" };
const HANDAKU = { は: "ぱ", ひ: "ぴ", ふ: "ぷ", へ: "ぺ", ほ: "ぽ" };
const toKata = (s) => s.replace(/[\u3041-\u3096]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));

const kana = [];
const push = (group, hira, roma) => kana.push({ group, hira, kata: toKata(hira), roma });

for (const [cons, chars] of rows) for (const ch of chars) push("清音", ch, romaji(ch, cons));
for (const [k, v] of Object.entries(DAKU)) push("濁音", v, romaji(k, k === "し" ? "j" : "g"));
// 浊音罗马字按行修正
for (const k of kana.filter((x) => x.group === "濁音")) {
  const base = Object.entries(DAKU).find(([, v]) => v === k.hira)?.[0];
  const line = "かさたは".includes(base) ? base : null;
  const cons = { か: "g", さ: "z", た: "d", は: "b" }[line] ?? "g";
  k.roma = romaji(base, cons);
}
for (const [k, v] of Object.entries(HANDAKU)) push("半濁音", v, romaji(k, "p"));
const YOUON = ["き", "し", "ち", "に", "ひ", "み", "り", "ぎ", "じ", "び", "ぴ"];
const YOUON_ROMA = { き: "ky", し: "sh", ち: "ch", に: "ny", ひ: "hy", み: "my", り: "ry", ぎ: "gy", じ: "j", び: "by", ぴ: "py" };
for (const base of YOUON) for (const small of "ゃゅょ") push("拗音", base + small, YOUON_ROMA[base] + { ゃ: "a", ゅ: "u", ょ: "o" }[small]);
fs.writeFileSync(path.join(OUT, "kana.json"), JSON.stringify(kana));

// ---------- 词表精简版（点击查词用） ----------
// u = 首次教这个词的单元：检索结果与阅读点词跳转用
const wordUnit = new Map();
for (const u of units) for (const id of u.newWordIds ?? []) if (!wordUnit.has(id)) wordUnit.set(id, u.id);
const wordsLite = words.map((w) => ({
  i: w.id, w: w.w, r: w.r, z: w.zh, p: w.pitch, a: audioOf(w.audio), l: w.level, u: wordUnit.get(w.id) ?? null,
  k: w.pos?.isVerb ? `v${w.pos.verbGroup ?? ""}` : w.pos?.adj ? `adj-${w.pos.adj}` : w.pos?.isNoun ? "n" : "",
  d: w.difficulty,
}));
fs.writeFileSync(path.join(OUT, "words-lite.json"), JSON.stringify(wordsLite));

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

function buildDrills(unit) {
  const drills = [];
  const ws = unit.newWordIds.map((id) => byId.get(id)).filter(Boolean);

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

  // 6) 听力题：听 TTS 选中文义（干扰项取自本课其他句子）
  let q = 0;
  for (const s of unit.sentences) {
    if (q >= 2) break;
    if (!s.ja || s.ja.length > 30 || !s.zh) continue;
    const others = unit.sentences.filter((t) => t.zh && t.zh !== s.zh);
    if (others.length < 3) continue;
    const seed = hashSeed(`listen|${unit.id}|${s.ja}`);
    const distract = [];
    const seen = new Set([s.zh]);
    for (const t of shuffleWith(seed, others)) {
      if (seen.has(t.zh)) continue;
      seen.add(t.zh);
      distract.push(t.zh);
      if (distract.length === 3) break;
    }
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

// ---------- 单元页数据 ----------
const index = [];
const grammarList = [];   // 语法手册（去重，按课程首次出现顺序）
const gSeen = new Set();
const listeningItems = []; // 听力库（每单元 2 题选择 + 2 题听写）
const MAX_SENT_WORDS = 900;

for (const u of units) {
  const ws = u.newWordIds.map((id) => byId.get(id)).filter(Boolean);
  const sentences = u.sentences.slice(0, 30).map((s) => ({
    ja: s.ja, ruby: fixRuby(s.ruby, s.ja), zh: s.zh, audio: audioOf(s.audio), src: s.src ?? "deck",
  }));

  const unitData = {
    id: u.id,
    index: u.index,
    level: u.level,
    stage: u.stage,
    grammar: u.grammar.map((gid) => {
      const g = gById.get(gid);
      if (!g) return null;
      return {
        id: g.id, pattern: g.pattern, formation: g.formation, meaningEn: g.meaningEn,
        tags: g.tags, notes: g.notes,
        examples: (g.examples ?? []).slice(0, 3).map((e) => ({ ja: e.ja, furigana: e.furigana, en: e.en })),
        zh: grammarZh[g.id] ?? null,
      };
    }).filter(Boolean),
    words: ws.map((w) => ({
      id: w.id, w: w.w, r: w.r, zh: w.zh, pitch: w.pitch, audio: audioOf(w.audio),
      pos: w.pos.raw, d: w.difficulty, confusable: w.confusable ?? null,
      ex: (w.sentences ?? []).slice(0, 2).map((s) => ({ ja: s.ja, ruby: fixRuby(s.ruby, s.ja), zh: s.zh, audio: audioOf(s.audio) })),
    })),
    sentences,
    drills: buildDrills(u),
  };

  fs.writeFileSync(path.join(OUT, "units", `${u.id}.json`), JSON.stringify(unitData));

  for (const g of unitData.grammar) {
    if (gSeen.has(g.id)) continue;
    gSeen.add(g.id);
    grammarList.push({
      id: g.id, pattern: g.pattern, formation: g.formation, meaningEn: g.meaningEn,
      tags: g.tags, notes: g.notes, zh: g.zh, examples: g.examples,
      unitId: u.id, level: u.level,
    });
  }
  unitData.drills.filter((d) => d.type === "listen").slice(0, 2).forEach((d, k) => {
    listeningItems.push({
      id: `${u.id}q${k}`, unitId: u.id, level: u.level, type: "quiz",
      text: d.text, ruby: d.ruby, options: d.options, answer: d.answer,
    });
  });
  unitData.sentences.filter((s) => s.ja && s.ja.length >= 5 && s.ja.length <= 30 && s.zh).slice(0, 2).forEach((s, k) => {
    listeningItems.push({
      id: `${u.id}d${k}`, unitId: u.id, level: u.level, type: "dictation",
      text: s.ja, ruby: s.ruby, zh: s.zh, audio: s.audio,
    });
  });

  index.push({
    id: u.id, level: u.level, stage: u.stage, n: u.index,
    g: u.grammarPatterns, wc: ws.length, sc: sentences.length,
    first: ws.slice(0, 3).map((w) => w.w).join("・"),
  });
}
fs.writeFileSync(path.join(OUT, "index.json"), JSON.stringify(index));
// ---------- 语法手册 + 听力库 + 短语手册 ----------
fs.writeFileSync(path.join(OUT, "grammar.json"), JSON.stringify(grammarList));
fs.writeFileSync(path.join(OUT, "listening.json"), JSON.stringify(listeningItems));
// 短语是手工内容（content/ 只读），原样发布
const phrasesPath = path.join(ROOT, "content", "phrases.json");
const hasPhrases = fs.existsSync(phrasesPath);
if (hasPhrases) fs.copyFileSync(phrasesPath, path.join(OUT, "phrases.json"));

// ---------- 媒体 ----------
// --no-media：确定性门禁（check-determinism）用，只验 data 产物，跳过音频大拷贝
const mediaSrc = path.join(ROOT, "public/media");
const mediaDst = path.join(SITE, "media");
if (!process.argv.includes("--no-media") && fs.existsSync(mediaSrc)) {
  fs.rmSync(mediaDst, { recursive: true, force: true });
  fs.cpSync(mediaSrc, mediaDst, { recursive: true });
}

const totalBytes = fs.readdirSync(path.join(OUT, "units")).reduce(
  (n, f) => n + fs.statSync(path.join(OUT, "units", f)).size, 0);
console.log(JSON.stringify({
  grammarWithZh: units.reduce((n, u) => n + u.grammar.filter((id) => grammarZh[id]).length, 0),
  kana: kana.length,
  wordsLite: `${(fs.statSync(path.join(OUT, "words-lite.json")).size / 1024 / 1024).toFixed(1)}MB`,
  units: index.length,
  unitJsonAvgKB: +(totalBytes / index.length / 1024).toFixed(1),
  drillsTotal: units.reduce((n, u) => n + buildDrillsCount(u), 0),
  grammar: grammarList.length,
  listening: listeningItems.length,
  phrases: hasPhrases ? JSON.parse(fs.readFileSync(phrasesPath, "utf8")).phraseCats?.length ?? 0 : 0,
  mediaCopied: fs.existsSync(mediaDst),
}, null, 2));

function buildDrillsCount(u) {
  return buildDrills(u).length;
}