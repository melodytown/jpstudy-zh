import { dialogueReader } from "./starter.mjs";
import { buildSegmenter } from "./tokenize.mjs";

const KANJI = /[一-鿿々〆]/;

export function evaluateCurriculum(words, grammar, units) {
  const segment = buildSegmenter(words);
  const dialogue = {
    N5: dialogueReader(words, ["N5"]),
    N4: dialogueReader(words, ["N5", "N4"]),
    N3: dialogueReader(words, ["N5", "N4", "N3"]),
  };
  const byId = new Map(words.map((w) => [w.id, w]));

  // 重建 tu（词 → 首次教学单元序号）
  const tu = new Map();
  for (const u of units) for (const id of u.newWordIds) if (!tu.has(id)) tu.set(id, u.index);

  const R = {};
  // 与排课逻辑独立分词一次。R1 检查首次出现位置，R4 只需知道最后一次出现位置。
  const lastSeen = new Map();

  // ---------- R1 句子可得性：句中每个词表词必须在本课之前（含本课）教过 ----------
  {
    let sentences = 0, violations = 0;
    const bad = [];
    for (const u of units) {
      for (const s of u.sentences) {
        sentences++;
        const reader = s.src === "dialogue" ? dialogue[u.level] : segment;
        const toks = reader(s.ja).filter((t) => t.kind === "word");
        for (const token of toks) lastSeen.set(token.id, u.index);
        const unknown = [...new Set(toks.filter((t) => (tu.get(t.id) ?? Infinity) > u.index).map((t) => `${t.w}@u${tu.get(t.id) ?? "?"}`))];
        if (unknown.length) {
          violations++;
          if (bad.length < 10) bad.push(`u${u.index}: ${s.ja} → 未教: ${unknown.join(",")}`);
        }
      }
    }
    R.R1 = { name: "句子可得性（每句未知词 = 0）", target: "0 违例", actual: violations, total: sentences, pass: violations === 0, samples: bad };
  }

  // ---------- R2 单单元负载 ----------
  {
    const limits = { words: 20, grammar: 3, kanji: 15 };
    const over = { words: [], grammar: [], kanji: [] };
    const taughtKanji = new Set();
    for (const u of units) {
      if (u.newWordIds.length > limits.words) over.words.push(`u${u.index}=${u.newWordIds.length}`);
      if (u.grammar.length > limits.grammar) over.grammar.push(`u${u.index}=${u.grammar.length}`);
      if (u.stage <= 2) {
        const fresh = new Set();
        for (const id of u.newWordIds) for (const ch of byId.get(id).w) if (KANJI.test(ch) && !taughtKanji.has(ch)) fresh.add(ch);
        if (fresh.size > limits.kanji) over.kanji.push(`u${u.index}=${fresh.size}`);
      }
      for (const id of u.newWordIds) for (const ch of byId.get(id).w) if (KANJI.test(ch)) taughtKanji.add(ch);
    }
    const total = over.words.length + over.grammar.length + over.kanji.length;
    R.R2 = { name: "单单元负载（新词≤20 语法≤3 新汉字≤15）", target: "0 违例", actual: total, over, pass: total === 0 };
  }

  // ---------- R3 语法点覆盖与顺序 ----------
  {
    const seen = new Map();
    let dup = 0, backwards = 0;
    const levelNum = (lv) => Number(lv[1]);
    let last = 5;
    for (const u of units) {
      const lv = u.level ? levelNum(u.level) : 5;
      if (lv > last) backwards++;
      last = lv;
      for (const g of u.grammar) {
        if (seen.has(g)) dup++;
        seen.set(g, u.index);
      }
    }
    const ids = new Set(grammar.map(g => g.id));
    const missing = [...ids].filter(id => !seen.has(id));
    const unknown = [...seen.keys()].filter(id => !ids.has(id));
    R.R3 = {
      name: "语法点不重复、按级别推进",
      target: "0 重复 / 0 倒退",
      actual: `${dup} 重复, ${backwards} 倒退`,
      coverage: `${ids.size - missing.length}/${ids.size}`, missing, unknown,
      pass: !dup && !backwards && !missing.length && !unknown.length,
    };
  }

  // ---------- R4 螺旋复现 ----------
  {
    let later = 0, zeroPlaced = 0, onlyOwnUnit = 0;
    const gaps = [];
    for (const [id, unitIdx] of tu) {
      const last = lastSeen.get(id);
      if (last > unitIdx) { later++; continue; }
      if (gaps.length < 10) gaps.push(byId.get(id).w);
      if (last == null) zeroPlaced++;
      else onlyOwnUnit++;
    }
    const none = zeroPlaced + onlyOwnUnit;
    const rate = later / tu.size;
    R.R4 = {
      name: "螺旋复现（每词在后续课内至少再现 1 次）",
      target: "≥ 80%",
      actual: `${(rate * 100).toFixed(1)}% (${later}/${tu.size})`,
      pass: rate >= 0.8,
      breakdown: { 无复现: none, 其中一次没被排进任何课: zeroPlaced, 只在教它的那一课出现: onlyOwnUnit },
      note: "未复现的主因是例句容量（每课上限）而不是语料量；提高 targetSentencesPerUnit 或继续补语料都能线性改善",
      sampleGaps: gaps,
    };
  }

  // ---------- R5 句长单调 ----------
  {
    const med = (arr) => {
      if (!arr.length) return 0;
      const s = [...arr].sort((a, b) => a - b);
      return s[Math.floor((s.length - 1) / 2)];
    };
    const byLevel = {};
    const violations = [];
    for (const lv of ["N5", "N4", "N3", "N2", "N1"]) {
      const us = units.filter((u) => u.level === lv);
      if (!us.length) continue;
      const lens = us.map((u) => med(u.sentences.map((s) => [...s.ja].length)));
      const third = Math.floor(us.length / 3);
      const head = med(lens.slice(0, third));
      const tail = med(lens.slice(-third));
      byLevel[lv] = { firstThirdMedian: head, lastThirdMedian: tail, delta: +(tail - head).toFixed(1) };
      if (tail < head - 1) violations.push(`${lv}: 前段${head} → 后段${tail}`);
    }
    R.R5 = { name: "句长随课程推进不减", target: "每级别后段 ≥ 前段-1", actual: violations.length ? violations.join("; ") : "全部通过", byLevel, pass: violations.length === 0 };
  }

  // ---------- R6 复习预算 ----------
  {
    const OFFSETS = [1, 2, 4, 8, 16, 32];
    const cardsByDay = new Map();
    for (const u of units) {
      for (const id of u.newWordIds) {
        for (const off of OFFSETS) {
          const d = u.index + off;
          if (d > units.length) continue;
          cardsByDay.set(d, (cardsByDay.get(d) || 0) + 1);
        }
      }
    }
    const minutes = [];
    for (const u of units) {
      const due = cardsByDay.get(u.index) || 0;
      const cards = due + u.newWordIds.length;            // 8s/卡
      const readingSec = u.sentences.length * 6;          // 例句精读 6s/句
      minutes.push({ unit: u.index, newWords: u.newWordIds.length, sentences: u.sentences.length, due, minutes: +((cards * 8 + readingSec) / 60).toFixed(1) });
    }
    const worst = [...minutes].sort((a, b) => b.minutes - a.minutes)[0];
    const over25 = minutes.filter((m) => m.minutes > 25).length;
    R.R6 = {
      name: "每日预算 ≤ 25 min（8s/卡 + 6s/句）",
      target: "0 天超 25 min",
      actual: `峰值 ${worst.minutes} min（unit ${worst.unit}），超限 ${over25} 天`,
      pass: over25 === 0,
      peak: worst,
    };
  }

  // ---------- 汇总 ----------
  const verdict = Object.values(R).every((r) => r.pass);
  return {
    curriculum: { units: units.length, words: tu.size, sentences: units.reduce((n, u) => n + u.sentences.length, 0) },
    verdict: verdict ? "PASS" : "FAIL",
    rules: R,
    generatedAt: new Date(0).toISOString(), // 保持可复现：不写真实时间
  };
}
