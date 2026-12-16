import { buildKana, buildKanaUnit } from "./kana.mjs";
import { completeRuby as fixRuby } from "./furigana.mjs";
import { buildSegmenter } from "./tokenize.mjs";
import { buildDrills, hashSeed, shuffleWith } from "./site-drills.mjs";
import { validateSource } from "./site-validate.mjs";

// 只生成数据，不接触磁盘。单元、手册和听力库共用同一份出题结果。
export function buildSiteData(source) {
  const { words, units, grammarZh, examplesZh, media, phrases } = source;
  const { byId, gById } = validateSource(source);
  const segment = buildSegmenter(words);
  const files = new Map();
  const audioOf = name => name && media.has(name) ? name : null;
  const kana = buildKana();
  files.set("kana.json", kana);

  // ---------- 词表精简版（点击查词用） ----------
  // u = 首次教这个词的单元：检索结果与阅读点词跳转用
  const wordUnit = new Map();
  for (const u of units) for (const id of u.newWordIds ?? []) if (!wordUnit.has(id)) wordUnit.set(id, u.id);
  const wordsLite = words.map((w) => ({
    i: w.id, w: w.w, r: w.r, z: w.zh, p: w.pitch, a: audioOf(w.audio), l: w.level, u: wordUnit.get(w.id) ?? null,
    k: w.pos?.isVerb ? `v${w.pos.verbGroup ?? ""}` : w.pos?.adj ? `adj-${w.pos.adj}` : w.pos?.isNoun ? "n" : "",
    d: w.difficulty,
  }));
  files.set("words-lite.json", wordsLite);

  // ---------- 单元页数据 ----------
  const index = [];
  const grammarList = [];   // 语法手册（去重，按课程首次出现顺序）
  const gSeen = new Set();
  const listeningItems = []; // 听力库（每单元 2 题选择 + 2 题听写）
  let drillsTotal = 0;

  for (const u of units) {
    const ws = u.newWordIds.map(id => byId.get(id));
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
        return {
          id: g.id, pattern: g.pattern, formation: g.formation, meaningEn: g.meaningEn,
          tags: g.tags, notes: g.notes,
          examples: (g.examples ?? []).slice(0, 3).map((e) => ({ ja: e.ja, furigana: e.furigana, en: e.en })),
          zh: grammarZh[g.id],
        };
      }),
      words: ws.map((w) => ({
        id: w.id, w: w.w, r: w.r, zh: w.zh, pitch: w.pitch, audio: audioOf(w.audio),
        pos: w.pos.raw, d: w.difficulty, confusable: w.confusable ?? null,
        ex: (w.sentences ?? []).slice(0, 2).map((s) => ({ ja: s.ja, ruby: fixRuby(s.ruby, s.ja), zh: s.zh, audio: audioOf(s.audio) })),
      })),
      sentences,
      drills: buildDrills(u, ws, byId, segment),
    };

    files.set(`units/${u.id}.json`, unitData);
    drillsTotal += unitData.drills.length;

    for (const g of unitData.grammar) {
      if (gSeen.has(g.id)) continue;
      gSeen.add(g.id);
      grammarList.push({
        id: g.id, pattern: g.pattern, formation: g.formation, meaningEn: g.meaningEn,
        tags: g.tags, notes: g.notes, zh: g.zh,
        examples: g.examples.map(e => ({ ...e, zh: examplesZh[e.ja] })),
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

  const u000 = buildKanaUnit(kana, hashSeed, shuffleWith);
  files.set("units/u000.json", u000);
  index.unshift({ id: "u000", level: "N5", stage: 1, n: 0, g: ["五十音"], wc: 0, sc: 0, first: "あ・か・さ" });
  files.set("index.json", index);
  files.set("grammar.json", grammarList);
  files.set("listening.json", listeningItems);
  if (phrases) files.set("phrases.json", phrases);

  const report = {
    grammarWithZh: grammarList.length, kana: kana.length, units: index.length,
    drillsTotal, grammar: grammarList.length, listening: listeningItems.length,
    examplesWithZh: grammarList.reduce((sum, g) => sum + g.examples.length, 0),
    phrases: phrases?.phraseCats.length ?? 0,
  };
  return { files, report };
}
