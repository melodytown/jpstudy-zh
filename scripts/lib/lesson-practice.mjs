import { hashSeed, shuffleWith } from "./site-drills.mjs";

// 标题跟随本课实际教的表达。巩固课换一个语境，重新使用上一课的句型。
const intentions = {
  "giving-receiving": "说清谁给了谁什么", change: "描述变化", purpose: "说明目的", completion: "交代结果",
  attempt: "说说尝试", state: "描述状态", time: "说明时间", appearance: "描述眼前的迹象",
  conjecture: "根据线索推测", degree: "说清程度", manner: "说明做法", decision: "说明决定",
  ability: "说说能做的事", voice: "辨认动作的参与者", conjugation: "变换动词形式", intention: "说出打算",
  command: "发出指令", prohibition: "提醒对方不要做", concession: "先让一步再表达", reason: "解释缘由",
  condition: "提出条件", contrast: "对照两种情况", desire: "表达愿望", emotion: "说出感受",
  possibility: "判断可能性", question: "把问题放进句子", quotation: "转述别人的话", limitation: "限定范围",
  hearsay: "转述听来的信息", honorific: "礼貌地谈论对方", humble: "谦逊地说自己的行动", request: "委婉提出请求",
  comparison: "说清差异", negation: "表达否定", quantity: "说明数量", emphasis: "强调重点",
  tendency: "描述倾向", obligation: "说明不得不做的事", politeness: "换成礼貌说法", permission: "确认许可",
  nominalization: "把一件事当作话题", regret: "表达遗憾", suggestion: "提出建议", advice: "给出忠告",
  example: "举例说明", recollection: "回忆往事", necessity: "说明必要性", topic: "引出话题",
  means: "说明途径", addition: "补充一条信息", simultaneity: "描述同时发生的事", standpoint: "表明立场",
  relation: "说明两者的联系", range: "说清范围", wish: "许下心愿", result: "说明事情的结局",
  exclusion: "指出例外", exclamation: "表达感叹", sequence: "理清先后顺序", invitation: "邀请对方",
  surprise: "表达意外", criticism: "表达不满",
};

export function expressionPractice(unit, grammar, translations) {
  if (!grammar?.examples?.length || !grammar.tags?.length) return null;
  const review = !unit.grammar.length;
  const examples = grammar.examples.slice(0, 3);
  const example = examples[review ? 1 : 0] ?? examples[0];
  const answer = translations[example.ja];
  const options = examples.map(e => translations[e.ja]);
  return {
    title: unit.scenario?.title ?? intentions[grammar.tags[0]] ?? "理解句意",
    task: unit.scenario?.task, review, pattern: grammar.pattern,
    ja: example.ja, furigana: example.furigana, zh: answer,
    question: { type: "particle", typeLabel: "读懂语境", prompt: example.ja, answer,
      options: shuffleWith(hashSeed(unit.id), options), instruction: "选出这句话在说什么", why: answer },
  };
}

// 入门课只考情境对话中的内容，不从补充语料中抽取未教的动词变形。
export function dialogueDrills(unit, words) {
  const lines = unit.sentences.slice(0, unit.lesson.turns);
  const seed = hashSeed(unit.id);
  const drills = (unit.lesson.checks ?? []).map(({ prompt, answer, wrong, why, label }) => ({
    type: "particle", typeLabel: label ?? "情境判断", prompt, answer, why,
    instruction: label ? "选出符合现场指示的答案" : "根据本课对话选择答案",
    options: shuffleWith(hashSeed(prompt), [answer, ...wrong]),
  }));
  const byLength = (a, b) => b.ja.length - a.ja.length;
  const replies = lines.filter((_, i) => i % 2).sort(byLength);
  for (const [i, line] of replies.slice(0, 2).entries()) {
    const options = [...new Set([line.zh, ...lines.map(l => l.zh)])].slice(0, 4);
    drills.push({ type: "listen", text: line.ja, ruby: line.ruby, answer: line.zh,
      options: shuffleWith(seed + i, options) });
  }
  const reply = replies.find(l => lines[lines.indexOf(l) - 1].ja.includes("か。")) ?? replies[0];
  const ask = lines[lines.indexOf(reply) - 1];
  drills.push({ type: "particle", typeLabel: "接一句", prompt: ask.ja, zh: "你要回答「" + reply.zh + "」",
    instruction: "选出对应的日语回答", answer: reply.ja, why: reply.zh,
    options: shuffleWith(seed, [...new Set([reply.ja, ...lines.map(l => l.ja)])].slice(0, 4)) });
  const used = new Set(lines.flatMap(l => l.wordIds));
  const pairs = [];
  for (const w of [...words].sort((a, b) => Number(used.has(b.id)) - Number(used.has(a.id)))) {
    if (pairs.some(([ja, zh]) => ja === w.w || zh === w.zh)) continue;
    pairs.push([w.w, w.zh]);
    if (pairs.length === 5) break;
  }
  drills.push({ type: "match", pairs });
  const main = lines.find(l => l.ja.includes("か。")) ?? ask;
  drills.push({ type: "speak", text: main.ja, ruby: main.ruby, zh: main.zh });
  for (const line of [...lines].sort(byLength).slice(0, 3)) {
    drills.push({ type: "zh2ja", ja: line.ja, zh: line.zh, ruby: line.ruby });
  }
  return drills;
}

function pickSpread(items, count, seed) {
  if (items.length <= count) return items.slice();
  const rotated = shuffleWith(seed, items);
  const step = rotated.length / count;
  return Array.from({ length: count }, (_, i) => rotated[Math.floor(i * step)]);
}

function drillKey(d) {
  return d.type + ":" + (d.prompt ?? d.text ?? d.ja ?? JSON.stringify(d.pairs ?? ""));
}

// 为全部 26 个篇章生成 6–8 题情景综合验收（御朱印通关挑战），完全确定性。
export function buildChapterChallenges(stages, unitMap, phrases) {
  const allCats = phrases?.phraseCats ?? [];
  const allCleanPhrases = allCats.flatMap(c => c.items ?? [])
    .filter(it => it.ja && it.zh && !/[_…]{2,}/.test(it.ja));

  const challenges = [];
  for (const stage of stages) {
    for (const chapter of stage.chapters) {
      const seed = hashSeed("challenge:" + chapter.id);
      const start = Number(chapter.unitRange[0].slice(1));
      const end = Number(chapter.unitRange[1].slice(1));
      const units = [];
      for (let n = start; n <= end; n++) {
        if (n === 0) continue;
        const u = unitMap.get("u" + String(n).padStart(3, "0"));
        if (u) units.push(u);
      }

      const used = new Set();
      const drills = [];
      const add = (d) => {
        if (!d || drills.length >= 8) return false;
        const k = drillKey(d);
        if (used.has(k)) return false;
        used.add(k);
        drills.push(d);
        return true;
      };

      // 1) 2 题情境/语境判断（跨单元均匀抽样）
      const contextPool = units.flatMap(u =>
        (u.drills ?? []).filter(d => d.type === "particle" && d.options?.length >= 3));
      for (const d of pickSpread(contextPool, 2, seed + 1)) add(d);

      // 2) 2 题听音选义
      const listenPool = units.flatMap(u =>
        (u.drills ?? []).filter(d => d.type === "listen" && d.options?.length >= 3));
      for (const d of pickSpread(listenPool, 2, seed + 2)) add(d);

      // 3) 2 题本篇场景短语应对（来自 chapter.phraseCatIds）
      const chapterPhrases = allCats
        .filter(c => chapter.phraseCatIds?.includes(c.id))
        .flatMap(c => c.items ?? [])
        .filter(it => it.ja && it.zh && !/[_…]{2,}/.test(it.ja));
      const pickedPhrases = pickSpread(chapterPhrases, 2, seed + 3);
      const distractorBase = [...chapterPhrases, ...allCleanPhrases];

      if (pickedPhrases[0]) {
        const item = pickedPhrases[0];
        const wrongs = [...new Set(shuffleWith(seed + 11, distractorBase.map(x => x.zh)).filter(z => z !== item.zh))].slice(0, 3);
        if (wrongs.length >= 2) {
          add({
            type: "particle", typeLabel: "场景短语",
            prompt: item.ja, instruction: "听到这句常用短语，它在说什么？",
            answer: item.zh, options: shuffleWith(seed + 12, [item.zh, ...wrongs]),
            why: item.ja + " ＝ " + item.zh,
          });
        }
      }
      if (pickedPhrases[1]) {
        const item = pickedPhrases[1];
        const wrongs = [...new Set(shuffleWith(seed + 21, distractorBase.map(x => x.ja)).filter(j => j !== item.ja))].slice(0, 3);
        if (wrongs.length >= 2) {
          add({
            type: "particle", typeLabel: "场景应对",
            prompt: "场景需求：「" + item.zh + "」", instruction: "选出最自然地道的日语说法",
            answer: item.ja, options: shuffleWith(seed + 22, [item.ja, ...wrongs]),
            why: item.ja + "（" + item.zh + "）",
          });
        }
      }

      // 4) 1 题篇章核心词配对（跨单元挑 5 词）
      const wordCandidates = shuffleWith(seed + 4, units.flatMap(u => u.words ?? []));
      const pairs = [];
      for (const w of wordCandidates) {
        if (!w.w || !w.zh) continue;
        if (pairs.some(([ja, zh]) => ja === w.w || zh === w.zh)) continue;
        pairs.push([w.w, w.zh]);
        if (pairs.length === 5) break;
      }
      if (pairs.length >= 4) add({ type: "match", typeLabel: "篇章词义配对", pairs });

      // 5) 1 题开口/造句输出（优先 zh2ja，其次 speak）
      const outputPool = units.flatMap(u =>
        (u.drills ?? []).filter(d => d.type === "zh2ja" || d.type === "speak"));
      for (const d of pickSpread(outputPool, 1, seed + 5)) add(d);

      // 6) 若不足 8 题，从本篇其余合格题型补足
      if (drills.length < 8) {
        const fallback = shuffleWith(seed + 6, units.flatMap(u =>
          (u.drills ?? []).filter(d => d.type !== "match")));
        for (const d of fallback) {
          if (drills.length >= 8) break;
          add(d);
        }
      }

      challenges.push({
        chapterId: chapter.id,
        stageId: stage.id,
        stageOrder: stage.order,
        stageName: stage.name,
        title: chapter.title,
        scene: chapter.scene,
        stamp: chapter.stamp ?? stage.stamp,
        level: stage.jlptMap.primary,
        unitRange: chapter.unitRange,
        drills,
      });
    }
  }
  return challenges;
}
