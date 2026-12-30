import { conjugate, toSurface } from "./conjugate.mjs";

// 情境对话按级别限制词表。复用活用器还原辞书形，避免把「会います」认成「会」。
// 遇到未覆盖的字或词形直接报错。排课与验收都从日文重新解析。
const forms = {
  間違える: "間違えました", 疲れる: "疲れた", 寝る: "寝たい",
  ある: "あります ありません", いる: "います いません", する: "します しました しましょう",
  行く: "行きます 行きました 行きません 行きましょう 行って 行った 行かなければ 行かなくても",
  来る: "来て 来ます 来ません 来られなくて", 見る: "見ます 見ません 見に 見にくい 見たり", 見せる: "見せます",
  怖い: "怖がります 怖がる", 甘い: "甘すぎる 甘すぎます", 作る: "作り方",
  重い: "重そう 重そうです 重そうですね",
  手伝う: "手伝わせて 手伝わせます",
  教える: "教えます", 渡す: "渡します", 会う: "会います", 読む: "読みます", 書く: "書きます 書かせて",
  泳ぐ: "泳ぎます 泳いだり", 持つ: "持ちましょう 持って", 掛かる: "掛かります",
  食べる: "食べたい 食べません", 買う: "買います 買いました 買った", 聞く: "聞きながら 聞きたい",
  並べる: "並べて", 切る: "切って", 入れる: "入れて 入れます 入れない 入れません", 座る: "座って", 入る: "入って",
  大きい: "大きかった 大きくない", 要る: "要ります 要りません", 明るい: "明るく", うるさい: "うるさくない",
  着く: "着きました 着いた", 乗る: "乗りました 乗りませんでした 乗れます", 待つ: "待っています",
  撮る: "撮りたい", 痛い: "痛がっています",
  降りる: "降りて", 歩く: "歩きます 歩いて", 置く: "置いた 置いて", 寒い: "寒く 寒がっています",
};
const endings = (
  "だ でしょう だろう なりません です でした ではありません か が は の で に へ を と や な も よ ね から まで までに ごろ くらい ほど ずつ ください て はいけません という したり こと 全然 なります ました ほう " +
  "し けど けれど けれども ば たら なら ために ように ようにします ようにしています ようになりました ようになった ようにする ようになる " +
  "ほしい ほしいんです ほしいんですが たがっています たがる がります がる かもしれない かもしれません かもしれませんね はず はずだ はずです はずがない はずがありません かどうか " +
  "しか ばかり ところ ところだ ところです やすい やすいです やすいですよ にくい にくいです にくいので らしい らしいです " +
  "ないといけない といけません なくちゃ させてください でございます ても構いません 構いません ばよかった たらどう ほうがいい とか など かな かしら ないで おきに 目 さ " +
  "あげます あげる あげた くれます くれました くれた くれる もらいます もらおう もらった もらう 伺っても 伺います 伺う " +
  "いきます いく いった きます くる きた おきます おきました おきましょう おこう おく おいた " +
  "いただけません しまいました しまいます しまう くださいました くださいます いただいた いただきました いただく みます みましょう みる " +
  "あります ありました ある います いました いません いる ようです ようだ みたい みたいです みたいだ " +
  "すぎる すぎます すぎました すぎて すぎた 方 ことにします ことにしました ことになりました ことになる ことができます ことができる " +
  "と思います と思っています と思う と言っていました と言います なさい ても でも のに ので んです んですよ んですか んですね そうなんです そうなんですか そうですね " +
  "とき あいだ あいだに 中 さん わかりました ついています しすぎて 飲み方 気をつけて しています していました して します " +
  "お ご ええ じゃあ あれ えっ ちょうど いっしょに いっしょ もう まだ ずっと ちょっと とても 本当 ください くださいね なるほど さっき だんだん 少しずつ そんなに もっと うち"
).split(" ");

function verbGroupOf(w) {
  if (w.pos?.isVerb) {
    if (w.w.endsWith("する") || w.r.endsWith("する")) return "vs";
    if (w.r === "くる" || w.w === "来る") return "vk";
    return w.pos.verbGroup === 1 ? "g5" : w.pos.verbGroup === 2 ? "g1" : null;
  }
  if (w.pos?.adj === "i") return "adji";
  return null;
}

export function dialogueReader(words, levels = ["N5"]) {
  const dict = new Map();
  const add = (surface, entry) => {
    if (surface && !dict.has(surface)) dict.set(surface, entry);
  };
  const allow = new Set(levels);
  const rank = (lv) => (lv === "N5" ? 0 : lv === "N4" ? 1 : 2);
  const entries = words
    .filter(w => allow.has(w.level))
    .sort((a, b) => rank(a.level) - rank(b.level) || Number(a.r === "ちゅう") - Number(b.r === "ちゅう"));
  for (const w of entries) {
    add(w.w, w);
    for (const form of forms[w.w]?.split(" ") ?? []) add(form, w);
  }
  for (const w of entries) {
    const grp = verbGroupOf(w);
    if (!grp || !w.r) continue;
    const conj = conjugate(w.r, grp);
    for (const vals of Object.values(conj)) {
      for (const v of vals) {
        const surf = toSurface(w.w, w.r, v);
        if (surf && surf.length >= 2) add(surf, w);
      }
    }
    const polite = conj.plain_polite?.[0];
    if (polite?.endsWith("ます")) {
      const stem = toSurface(w.w, w.r, polite.slice(0, -2));
      if (stem && stem.length >= 2) add(stem, w);
    }
  }
  for (const suffix of endings) add(suffix, null);
  if (allow.has("N3")) {
    for (const form of ["わけ", "わけじゃない", "ものだ", "ものです", "くせに", "わりに",
      "んだ", "だった", "うん", "ああ", "みない", "みたら", "たい", "たくて"]) add(form, null);
    for (const form of ["たまらない", "たまらなかった", "みよう", "もん", "って", "について", "によって", "によると"]) add(form, null);
    // 第九篇的接续成分按完整句型识别，保留单独出现的「おかげ」等词的首教限制。
    for (const form of ["おかげで", "につれて", "とともに", "っぽい", "ような", "ようでした", "さえ", "こそ", "ございました"]) add(form, null);
    if (dict.get("感動")) add("感動的", dict.get("感動"));
    // 「来そうにない」里的「来そう」读作きそう，按「来る」处理。
    for (const [base, variants] of Object.entries({
      来る: ["来た", "来ない", "来そう", "来たら", "来て", "来ました", "来よう", "来たい"], 見る: ["見たい"], 待つ: ["待たせて"],
      ごめんなさい: ["ごめん"],
    })) {
      if (dict.get(base)) for (const form of variants) dict.set(form, dict.get(base));
    }
  }
  if (allow.has("N5") && !allow.has("N4")) add("あ", null);
  for (const aux of ["しまいました", "しまいます", "しまった", "ありがとうございます", "てしまいました", "てしまいます", "てしまった", "てしまう", "ておきました", "ておきます", "ておきましょう", "ておこう", "ておく", "ておいた", "てみました", "てみます", "てみましょう", "てみる", "てあります", "てありました", "てある", "ていきます", "ていく", "てきます", "てくる", "てきた", "てくれます", "てくれました", "てくれる", "てもらいます", "てもらいました", "てもらう", "てあげます", "てあげる", "てくださいます", "てくださいました", "てくださる", "ていただきます", "ていただいた", "ていただく", "ていただけますか", "ていただけませんか", "てくれませんか", "てほしい", "てほしいんです", "てほしいんですが", "させられました", "させられた", "させられる", "ていました", "ています", "ていません", "ている"]) {
    dict.set(aux, null);
  }
  for (const [form, base] of Object.entries({
    お願いします: "お願い", ください: "下さい", 階: "〜階", 回: "〜回", 枚: "〜枚", 屋: "〜屋", 個: "〜個", 分: "〜分",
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
        // 只在「～て／でたまらない」中按程度补语处理，保留实义动词「たまる」的首教检查。
        const degree = allow.has("N3") && (s === "たまらない" || s === "たまらなかった") && /[てで]/.test(text[i - 1]);
        const hit = degree ? null : s === "何" && text[j] === "時" ? nan ?? dict.get(s) : dict.get(s);
        path[i] = hit ? [{ kind: "word", s, id: hit.id, w: hit.w }, ...path[j]] : path[j];
        break;
      }
    }
    if (!path[0]) throw Error("入门对话无法识别 " + text);
    return path[0];
  };
}

export function parseRuby(marked) {
  const ruby = [];
  let end = 0;
  for (const m of marked.matchAll(/([一-龥々]+)\[([ぁ-ゖ]+)\]/g)) {
    if (m.index > end) ruby.push([marked.slice(end, m.index), null]);
    ruby.push([m[1], m[2]]);
    end = m.index + m[0].length;
  }
  if (end < marked.length) ruby.push([marked.slice(end), null]);
  if (ruby.some(([s, r]) => !r && /[一-龥々\[\]]/.test(s))) throw Error("日文缺少注音 " + marked);
  return { ja: ruby.map(([s]) => s).join(""), ruby };
}

export function dialogueLine({ ja: marked, zh }, read) {
  if (!zh) throw Error("对话缺少译文 " + marked);
  const { ja, ruby } = parseRuby(marked);
  const toks = read(ja).filter(t => t.kind === "word");
  return { ja, ruby, zh, src: "dialogue", audio: null, len: [...ja].length,
    wordIds: [...new Set(toks.map(t => t.id))] };
}

// 为 N4 等进阶课程增量挂载原创情境对话，并硬校验 R1（每句不含未教词）。
export function applyScenarioLessons(units, words, lessonsByGrammar, segment, tu) {
  if (!lessonsByGrammar) return;
  const byId = new Map(words.map(w => [w.id, w]));
  for (const u of units) {
    if (u.lesson) continue;
    const entry = lessonsByGrammar[u.grammar[0]];
    if (!entry) continue;
    const { dialogue, ...lesson } = entry;
    if (!lesson.title || !lesson.goal || !lesson.tip || !lesson.task || !Array.isArray(dialogue) || dialogue.length < 4) {
      throw Error("情境课配置异常 " + u.id);
    }
    if (!lesson.checks?.length || lesson.checks.some(q => !q.prompt || !q.answer || !q.why || new Set([q.answer, ...q.wrong]).size !== 3)) {
      throw Error(u.id + " 情境判断题配置异常");
    }
    if (lesson.roles) {
      if (lesson.roles.length !== 2 || !lesson.roles.includes("你") || dialogue.length % 2 ||
          !lesson.model || !lesson.chunks?.length || !lesson.signs?.length) throw Error(u.id + " 情境课互动材料不完整");
      if (segment(lesson.model).some(t => (tu.get(t.id) ?? Infinity) > u.index)) throw Error(u.id + " 示范回答含未教词");
    }
    const lines = dialogue.map(s => dialogueLine(s, segment));
    for (const line of lines) {
      const bad = line.wordIds.filter(id => (tu.get(id) ?? Infinity) > u.index);
      if (bad.length) {
        const names = bad.map(id => `${byId.get(id)?.w ?? id}@u${tu.get(id) ?? "?"}`).join(", ");
        throw Error(`${u.id} 原创对话含未教词: ${line.ja} -> ${names}`);
      }
    }
    const cap = Math.max(lines.length, u.sentences.length);
    const merged = [...lines, ...u.sentences.filter(s => !lines.some(l => l.ja === s.ja))].slice(0, cap);
    u.sentences = merged;
    u.lesson = { ...lesson, turns: lines.length };
  }
}

export function planStarter(words, items, lessons, chapters) {
  const pool = words.filter(w => w.level === "N5");
  const lookup = new Map(items.map(g => [g.id, g]));
  const read = dialogueReader(words);
  const learned = new Set();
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
    newWordIds.forEach(id => learned.add(id));
    if (chapter.mission || lesson.roles) {
      if (lesson.roles?.length !== 2 || !lesson.chunks?.length || !lesson.signs?.length || dialogue.length % 2) {
        throw Error(id + " 缺少角色、场景材料、完整对话或排序练习");
      }
      for (const sentence of lesson.swap?.answers ?? [lesson.model]) {
        if (!sentence || read(sentence).some(t => !learned.has(t.id))) throw Error(id + " 口语任务缺失或含未教词");
      }
    }
    const sentences = dialogue.map(s => dialogueLine(s, read));
    return { id, index, level: "N5", stage: 1, chapterId: chapter.id, grammar,
      grammarPatterns: grammar.map(gid => lookup.get(gid).pattern), newWordIds,
      lesson: { ...lesson, turns: sentences.length }, sentences };
  });
  if (pool.length) throw Error("入门课遗漏词条 " + pool.map(w => w.w));
  return units;
}
