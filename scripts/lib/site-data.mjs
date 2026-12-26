import { expressionPractice, dialogueDrills, buildChapterChallenges } from "./lesson-practice.mjs";
import { chapterMap, wordTopics } from "./curriculum.mjs";
import { buildKana, buildKanaUnit } from "./kana.mjs";
import { completeRuby as fixRuby } from "./furigana.mjs";
import { buildSegmenter } from "./tokenize.mjs";
import { buildDrills, hashSeed, shuffleWith } from "./site-drills.mjs";
import { validateSource } from "./site-validate.mjs";

// 只生成数据，不接触磁盘。单元、手册和听力库共用同一份出题结果。
export function buildSiteData(source) {
  const { words, units, grammarZh, examplesZh, media, phrases, ttsAudio } = source;
  const { byId, gById } = validateSource(source);
  const segment = buildSegmenter(words);
  const files = new Map();
  const chapters = source.stages && chapterMap(source.stages, source.grammar, phrases);
  if (chapters) {
    if (chapters.size !== units.length + 1 || units.some((u, i) =>
      u.index !== i + 1 || chapters.get(u.index)?.chapter.id !== u.chapterId ||
      chapters.get(u.index)?.stage.jlptMap.primary !== u.level)) {
      throw Error("篇章与排课数据不一致，请重新运行 05");
    }
    files.set("curriculum-stages.json", { stages: source.stages });
  }
  const audioOf = name => name && media.has(name) ? name : null;
  const ttsItems = ttsAudio?.items ?? {};
  const ttsRoles = ttsAudio?.roles ?? {};
  const SPEAKER_ROLE = { 你: "default", 澪: "mio", 站员: "male", 职员: "male", 店员: "male", 司机: "male", 摊主: "male", 同伴: "male", 医生: "male", 房东: "male" };
  const ttsOf = (text, role = "default") => {
    const key = text ? String(text).trim() : "";
    if (!key) return null;
    const file = (role !== "default" ? ttsRoles[role]?.[key] : null) ?? ttsItems[key] ?? null;
    return file && media.has(file) ? file : null;
  };
  const kana = buildKana().map((k) => {
    const audio = ttsOf(k.hira);
    return audio ? { ...k, audio } : k;
  });
  files.set("kana.json", kana);
  if (ttsAudio) files.set("tts-audio.json", ttsAudio);

  // ---------- 词表精简版（点击查词用） ----------
  // u = 首次教这个词的单元：检索结果与阅读点词跳转用
  const wordUnit = new Map();
  for (const u of units) for (const id of u.newWordIds ?? []) if (!wordUnit.has(id)) wordUnit.set(id, u.id);
  const wordsLite = words.map((w) => ({
    i: w.id, w: w.w, r: w.r, z: w.zh, p: w.pitch, a: audioOf(w.audio), l: w.level, u: wordUnit.get(w.id) ?? null,
    k: w.pos?.isVerb ? `v${w.pos.verbGroup ?? ""}` : w.pos?.adj ? `adj-${w.pos.adj}` : w.pos?.isNoun ? "n" : "",
    d: w.difficulty, rank: w.freqRank, topics: wordTopics(w),
  }));
  files.set("words-lite.json", wordsLite);

  // ---------- 单元页数据 ----------
  const index = [];
  const grammarList = [];   // 语法手册（去重，按课程首次出现顺序）
  const gSeen = new Set();
  const listeningItems = []; // 听力库（每单元 2 题选择 + 2 题听写）
  const unitMap = new Map();
  let drillsTotal = 0;

  let lastGrammar;
  for (const u of units) {
    if (u.grammar.length) lastGrammar = gById.get(u.grammar[0]);
    const focus = u.lesson ? null : expressionPractice(u, lastGrammar, examplesZh);
    const ws = u.newWordIds.map(id => byId.get(id));
    const speakers = u.lesson?.roles ?? null;
    const turns = u.lesson?.turns ?? 0;
    const dialogueAudio = new Map();
    const sentences = u.sentences.slice(0, 30).map((s, idx) => {
      const role = idx < turns && speakers ? (SPEAKER_ROLE[speakers[idx % 2]] ?? "default") : "default";
      const audio = audioOf(s.audio) || ttsOf(s.ja, role);
      if (idx < turns && audio) dialogueAudio.set(s.ja, audio);
      return {
        ja: s.ja, ruby: fixRuby(s.ruby, s.ja), zh: s.zh, audio, src: s.src ?? "deck",
      };
    });

    const unitData = {
      id: u.id,
      index: u.index,
      level: u.level,
      stage: u.stage,
      lesson: u.lesson,
      focus: focus ? { ...focus, question: undefined } : undefined,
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
        id: w.id, w: w.w, r: w.r, zh: w.zh, pitch: w.pitch, audio: audioOf(w.audio) || ttsOf(w.w),
        pos: w.pos.raw, d: w.difficulty, confusable: w.confusable ?? null,
        ex: (w.sentences ?? []).slice(0, 2).map((s) => ({
          ja: s.ja, ruby: fixRuby(s.ruby, s.ja), zh: s.zh,
          audio: audioOf(s.audio) || dialogueAudio.get(s.ja) || ttsOf(s.ja),
        })),
      })),
      sentences,
      drills: u.lesson ? dialogueDrills(u, ws) : buildDrills(u, ws, byId, segment),
    };
    for (const d of unitData.drills) {
      if (d.type === "listen" || d.type === "speak") {
        const a = dialogueAudio.get(d.text) || ttsOf(d.text);
        if (a) d.audio = a;
      } else if (d.type === "zh2ja" && d.place) {
        const a = ttsOf(d.ja);
        if (a) d.audio = a;
      }
    }

    if (focus) unitData.drills.unshift(focus.question);
    if (u.lesson) {
      for (const word of unitData.words) {
        const pos = u.sentences.findIndex(s => s.src === "dialogue" && s.wordIds.includes(word.id));
        if (pos >= 0) {
          word.inDialogue = true;
          word.ex.unshift(sentences[pos]);
        }
      }
    }
    files.set(`units/${u.id}.json`, unitData);
    unitMap.set(u.id, unitData);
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
        ...(d.audio ? { audio: d.audio } : {}),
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
      wordIds: u.newWordIds, chapterId: u.chapterId, scene: u.lesson?.title ?? focus?.title ?? chapters?.get(u.index).chapter.scene,
      keyLine: u.lesson ? sentences[0].ja : focus?.ja, reviewPattern: focus?.review ? focus.pattern : undefined,
      g: u.grammarPatterns, wc: ws.length, sc: sentences.length,
      first: ws.slice(0, 3).map((w) => w.w).join("・"),
    });
  }

  const u000 = buildKanaUnit(kana, hashSeed, shuffleWith);
  for (const d of u000.drills) {
    if (d.type === "listen" || d.type === "speak") {
      const audio = ttsOf(d.text);
      if (audio) d.audio = audio;
    }
  }
  files.set("units/u000.json", u000);
  index.unshift({ id: "u000", level: "N5", stage: 1, n: 0, wordIds: [], chapterId: chapters?.get(0).chapter.id, scene: chapters?.get(0).chapter.scene, g: ["五十音"], wc: 0, sc: 0, first: "あ・か・さ" });
  files.set("index.json", index);
  files.set("grammar.json", grammarList);
  files.set("listening.json", listeningItems);
  if (phrases) {
    const enrichedPhrases = {
      ...phrases,
      phraseCats: phrases.phraseCats.map((cat) => ({
        ...cat,
        items: cat.items.map((it) => {
          const audio = ttsOf(it.ja);
          return audio ? { ...it, audio } : it;
        }),
      })),
    };
    files.set("phrases.json", enrichedPhrases);
  }
  const challenges = chapters ? buildChapterChallenges(source.stages, unitMap, phrases, source.missions) : [];
  for (const ch of challenges) {
    for (const rd of [ch, ch.alternate].filter(Boolean)) {
      for (const d of rd.drills ?? []) {
        if (d.type === "listen" || d.type === "speak") {
          const a = ttsOf(d.text);
          if (a) d.audio = a;
        } else if (d.type === "zh2ja") {
          const a = ttsOf(d.ja);
          if (a) d.audio = a;
        }
      }
    }
  }
  if (chapters) files.set("challenges.json", challenges);

  const report = {
    grammarWithZh: grammarList.length, kana: kana.length, units: index.length,
    drillsTotal, grammar: grammarList.length, listening: listeningItems.length,
    examplesWithZh: grammarList.reduce((sum, g) => sum + g.examples.length, 0),
    phrases: phrases?.phraseCats.length ?? 0,
    challenges: challenges.length,
  };
  return { files, report };
}
