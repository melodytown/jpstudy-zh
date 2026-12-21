// 入门对话限定在本级词表。按明确的词形还原辞书形，避免把「会います」认成「会」。
// 遇到未覆盖的字或词形直接报错。排课与验收都从日文重新解析。
const forms = {
  間違える: "間違えました", 疲れる: "疲れた", 寝る: "寝たい",
  ある: "あります ありません", いる: "います いません", する: "します しました しましょう",
  行く: "行きます 行きました 行きません 行きましょう 行って 行った 行かなければ 行かなくても",
  来る: "来て", 見る: "見ます 見ません 見に", 見せる: "見せます",
  教える: "教えます", 渡す: "渡します", 会う: "会います", 読む: "読みます", 書く: "書きます",
  泳ぐ: "泳ぎます 泳いだり", 持つ: "持ちましょう 持って", 掛かる: "掛かります",
  食べる: "食べたい 食べません", 買う: "買います 買いました 買った", 聞く: "聞きながら",
  並べる: "並べて", 切る: "切って", 入れる: "入れて 入れます 入れない 入れません", 座る: "座って", 入る: "入って",
  大きい: "大きかった 大きくない", 要る: "要ります 要りません", 明るい: "明るく", うるさい: "うるさくない",
  着く: "着きました 着いた", 乗る: "乗りました 乗りませんでした", 待つ: "待っています",
  降りる: "降りて", 歩く: "歩きます 歩いて", 置く: "置いた", 寒い: "寒く",
};
const endings = "あ だ でしょう なりません です でした ではありません か が は の で に へ を と や な も よ ね から まで ごろ くらい ください て はいけません という したり こと 全然 なります ました ほう".split(" ");

export function dialogueReader(words) {
  const dict = new Map();
  const add = (surface, entry) => {
    if (!dict.has(surface)) dict.set(surface, entry);
  };
  const entries = words.filter(w => w.level === "N5").sort((a, b) => Number(a.r === "ちゅう") - Number(b.r === "ちゅう"));
  for (const w of entries) {
    add(w.w, w);
    for (const form of forms[w.w]?.split(" ") ?? []) add(form, w);
  }
  for (const suffix of endings) add(suffix, null);
  for (const [form, base] of Object.entries({
    お願いします: "お願い", ください: "下さい", 階: "〜階", 回: "〜回",
  })) {
    const w = entries.find(w => w.w === base);
    if (w) dict.set(form, w);
  }
  const nan = entries.find(w => w.w === "何" && w.r === "なん");
  return text => {
    const path = Array(text.length + 1);
    path[text.length] = [];
    for (let i = text.length - 1; i >= 0; i--) {
      if (/[「」、。！？]/.test(text[i])) { path[i] = path[i + 1]; continue; }
      for (let j = Math.min(text.length, i + 12); j > i; j--) {
        const s = text.slice(i, j);
        if (!path[j] || !dict.has(s)) continue;
        const hit = s === "何" && text[j] === "時" ? nan ?? dict.get(s) : dict.get(s);
        path[i] = hit ? [{ kind: "word", s, id: hit.id, w: hit.w }, ...path[j]] : path[j];
        break;
      }
    }
    if (!path[0]) throw Error("入门对话无法识别 " + text);
    return path[0];
  };
}

export function dialogueLine({ ja: marked, zh }, read) {
  const ruby = [];
  let end = 0;
  for (const m of marked.matchAll(/([一-龥々]+)\[([ぁ-ゖ]+)\]/g)) {
    if (m.index > end) ruby.push([marked.slice(end, m.index), null]);
    ruby.push([m[1], m[2]]);
    end = m.index + m[0].length;
  }
  if (end < marked.length) ruby.push([marked.slice(end), null]);
  if (!zh || ruby.some(([s, r]) => !r && /[一-龥々\[\]]/.test(s))) throw Error("对话缺少注音或译文 " + marked);
  const ja = ruby.map(([s]) => s).join("");
  return { ja, ruby, zh, src: "dialogue", audio: null, len: [...ja].length,
    wordIds: [...new Set(read(ja).map(t => t.id))] };
}

export function planStarter(words, items, lessons, chapters) {
  const pool = words.filter(w => w.level === "N5");
  const lookup = new Map(items.map(g => [g.id, g]));
  const read = dialogueReader(words);
  const units = lessons.map(({ id, grammar, words: names, dialogue, ...lesson }, i) => {
    const index = i + 1;
    const chapter = chapters.get(index).chapter;
    if (id !== "u" + String(index).padStart(3, "0") || !lesson.task || dialogue.length < 4) throw Error("入门课配置异常 " + id);
    if (!lesson.title || !lesson.tip || !lesson.goal || !lesson.checks?.length ||
        lesson.checks.some(q => !q.prompt || !q.answer || !q.why || new Set([q.answer, ...q.wrong]).size !== 3)) {
      throw Error(id + " 情境或判断题配置异常");
    }
    const newWordIds = names.map(name => {
      const [word, reading] = name.split(":");
      const pos = pool.findIndex(w => w.w === word && (!reading || w.r === reading));
      if (pos < 0) throw Error(id + " 词表冲突 " + name);
      return pool.splice(pos, 1)[0].id;
    });
    for (const gid of grammar) if (!lookup.has(gid)) throw Error(id + " 语法冲突 " + gid);
    const sentences = dialogue.map(s => dialogueLine(s, read));
    return { id, index, level: "N5", stage: 1, chapterId: chapter.id, grammar,
      grammarPatterns: grammar.map(gid => lookup.get(gid).pattern), newWordIds,
      lesson: { ...lesson, turns: sentences.length }, sentences };
  });
  if (pool.length) throw Error("入门课遗漏词条 " + pool.map(w => w.w));
  return units;
}
