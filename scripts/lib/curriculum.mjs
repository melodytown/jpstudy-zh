import { planStarter, applyScenarioLessons, dialogueReader } from "./starter.mjs";
import { buildSegmenter } from "./tokenize.mjs";

const LEVELS = { N5: 1, N4: 2, N3: 3, N2: 4, N1: 5 };
const KANJI = /[一-鿿々〆]/;
const CONFIG = {
  minSentenceLen: 5,
  levels: ["N5", "N4", "N3", "N2", "N1"],
  grammarPerUnit: 2,
  wordsPerUnit: 20,
  targetSentencesPerUnit: 24,
  maxSentenceLen: { 1: 22, 2: 28, 3: 34, 4: 40, 5: 46 },
  kanjiPerUnit: 15,
};

// 只按词形和首要释义打软标签。无匹配的通用词保留原有优先级。
const topics = {
  饮食: /食|饭|餐|菜|肉|鱼|米|酒|饮|茶|咖啡|糖|盐|味道|烤|煮|果汁|牛奶|面包|鸡蛋|蔬菜|水果|甜点|厨房|汤|饼|寿司|点心|点菜|菜单|外卖/,
  交通: /车|站|路|机场|飞机|交通|列車|駅|电梯|行李|旅游|旅行|地图|出发|到达|乘|驾驶|步行|船|港口|航班|车票|地铁|旅馆|方向|道路/,
  医疗: /医|病|药|痛|疼|受伤|健康|骨|血|治疗|症|身体|感冒|呼吸|咳|发烧|体温|皮肤|护理|疲劳|疫苗|诊断|疗养|救护/,
  居住: /家|住|房|屋|宅|门|窗|室|衣|床|洗|浴|家具|电器|商店|买|卖|购物|收拾|打扫|租|邻居|超市|日用|生活|价格|付款|现金|时钟/,
  职场商务: /工作|劳务|职|会議|会议|上班|下班|商务|公司|业务|经营|行业|工厂|生产|企业|顾客|客户|邮件|电话|合同|报告|销售|管理|联络|联系|商谈|雇|工资|办公|交涉|申请|手续|计划|培训|雇用|就业|辞职|汇报|商品|交易|信息|通知/,
  文娱媒体: /剧|映画|电影|电视|音乐|演出|节目|广播|小说|作品|艺术|游戏|动画|歌曲|唱|舞蹈|娱乐|杂志|媒体|漫画|网络|舞台|乐器|广告|摄影|照片|表演|出版|阅读|文章|书籍|台词|观众|故事|比赛|运动员|体育/,
  社会时政: /国|社会|政府|政|党|法律|法令|权利|经济|民|公共|制度|战争|新闻|历史|研究|科学|技术|教育|文化|司法|税|警察|犯罪|国际|环境|议会|资源|金融|货币|贸易|市场|选举|规定|组织|团体|发展|改革|政策|法案|条例/,
  自然文学: /山|川|河|海|水|天|空|星|月光|阳光|风|雪|雨|季|春|夏|秋|冬|花|树|木|动物|植物|森林|自然|景色|风景|夜晚|光线|文学|诗|美丽|鸟|草|云|湖|沙|石|土地|田野|声音|色彩|明亮|黑暗|香气|寂静|柔软/,
  社交情感: /人|朋友|情|心|感|笑|哭|喜欢|讨厌|高兴|开心|悲|怒|害怕|惊|担忧|担心|态度|意见|请求|礼貌|打招呼|寒暄|同意|反对|关心|思考|想法|认为|交往|爱|恨|说话|谈话|对话|问候|承认|感谢|道歉|希望|愿望|性格|关系|邀请|约定|快乐|幸福|愉快|烦恼|失望|期待|抱怨|遗憾|表达/,
};
const rules = Object.entries(topics);
export function wordTopics(w) {
  const text = w.w + " " + (w.zh ?? "").split(/[，；（]/, 1)[0];
  return rules.filter(([, re]) => re.test(text)).map(([name]) => name);
}

export function chapterMap(stages, grammar, phrases) {
  const map = new Map();
  const levels = new Map(grammar.map(g => [g.id, g.level]));
  const reserved = new Set();
  const cats = new Set(phrases.phraseCats.map(c => c.id));
  let seq = 0;
  for (const [i, stage] of stages.entries()) {
    if (stage.id !== "s" + (i + 1) || stage.order !== i + 1 || !stage.chapters.length) throw Error("幕编号异常");
    for (const chapter of stage.chapters) {
      const { id, unitRange, grammarIds, phraseCatIds, lifeTasks } = chapter;
      const [a, b] = unitRange.map(u => Number(u.slice(1)));
      if (unitRange.length !== 2 || unitRange.some(u => !/^u\d{3}$/.test(u)) ||
          id !== "c" + String(++seq).padStart(2, "0") || a !== map.size || !Number.isInteger(b) || b < a ||
          !chapter.topics.length || chapter.topics.some(t => !Object.hasOwn(topics, t)) ||
          lifeTasks.length < 3 || lifeTasks.length > 4 || new Set(lifeTasks).size !== lifeTasks.length || phraseCatIds.some(p => !cats.has(p))) throw Error("篇章配置异常 " + id);
      for (const gid of grammarIds) {
        if (reserved.has(gid) || levels.get(gid) !== stage.jlptMap.primary) throw Error(id + " 语法配置异常 " + gid);
        reserved.add(gid);
      }
      for (let n = a; n <= b; n++) map.set(n, { stage, chapter });
    }
  }
  return map;
}

// 累计取整使任意前缀与理想配额相差不到一个语法点。先预留各篇必讲语法。
function spreadGrammar(items, lessons) {
  const slots = lessons.map((_, i) => Math.round((i + 1) * items.length / lessons.length)
    - Math.round(i * items.length / lessons.length));
  const byId = new Map(items.map(g => [g.id, g]));
  const chapters = [...new Set(lessons)];
  const pinned = new Set(chapters.flatMap(c => c?.grammarIds ?? []));
  const rest = items.filter(g => !pinned.has(g.id));
  const result = [];
  for (const c of chapters) {
    const sizes = slots.filter((_, i) => lessons[i] === c);
    const count = sizes.reduce((a, b) => a + b, 0);
    const focus = (c?.grammarIds ?? []).map(id => byId.get(id));
    if (focus.length > count) throw Error(c.id + " 重点语法超出容量");
    const queue = focus.concat(rest.splice(0, count - focus.length));
    for (const size of sizes) result.push(queue.splice(0, size));
  }
  return result;
}

export function buildCurriculum(words, grammar, extra = [], chapters = null, starter = null, scenarioLessons = null) {
  const { units, tu } = planUnits(words, grammar, extra, chapters, starter);
  if (tu.size !== words.length || (chapters && chapters.size !== units.length + 1)) throw Error("词表或篇章覆盖不完整");
  const { accepted, dropped } = collectSentences(words, extra, units, tu);
  dropped.beyondCurriculum += assignSentences(units, tu, accepted);
  if (scenarioLessons) {
    for (const level of ["N4", "N3"]) {
      const read = dialogueReader(words, CONFIG.levels.slice(0, LEVELS[level]));
      applyScenarioLessons(units.filter(u => u.level === level), words, scenarioLessons, read, tu);
    }
  }
  const byId = new Map(words.map(w => [w.id, w]));
  return { units, report: summarize(units, tu, dropped, byId) };
}

// 每个难度带按所跨课时轮流领取主题词，未命中的位置按语料频次补齐。
// 先分配只能归入一种主题的词，以便多义词还能补到别的篇章。
function cluster(pool, lessons, quotas) {
  const seats = lessons.flatMap((_, i) => Array(quotas[i]).fill(i));
  const order = [];
  for (let start = 0; start < pool.length;) {
    let end = start + 1;
    while (end < pool.length && pool[end].band === pool[start].band) end++;
    const band = pool.slice(start, end);
    const buckets = new Map();
    for (const x of [...band].sort((a, b) => a.tags.length - b.tags.length)) {
      for (const t of x.tags) {
        if (!buckets.has(t)) buckets.set(t, []);
        buckets.get(t).push(x);
      }
    }
    const groups = [];
    for (let pos = start; pos < end;) {
      let size = 1;
      while (pos + size < end && seats[pos + size] === seats[pos]) size++;
      const chapter = lessons[seats[pos]];
      const targets = [...(chapter?.topics ?? [])];
      if (groups.length % 2) targets.reverse();
      groups.push({ size, targets, picks: [] });
      pos += size;
    }
    const taken = new Set();
    for (let round = 0; round < CONFIG.wordsPerUnit; round++) {
      for (const { size, targets, picks } of groups) {
        if (round >= size) continue;
        for (const t of targets) {
          const bucket = buckets.get(t);
          while (bucket?.length && taken.has(bucket[0])) bucket.shift();
          if (!bucket?.length) continue;
          const x = bucket.shift();
          taken.add(x);
          picks.push(x);
          break;
        }
      }
    }
    const rest = band.filter(x => !taken.has(x));
    for (const { picks, size } of groups) order.push(...picks, ...rest.splice(0, size - picks.length));
    start = end;
  }
  return order;
}

function planUnits(words, grammar, extra, chapters, starter) {
  const units = [];
  const tu = new Map();
  const freq = new Map(words.map(w => [w.id, w.sentences.length]));
  for (const s of extra) for (const id of s.wordIds) freq.set(id, (freq.get(id) ?? 0) + 1);
  const taughtKanji = new Set();
  for (const level of CONFIG.levels) {
    const stage = LEVELS[level]; // 旧字段仍是难度档，供 R2 和精读句长上限使用
    const items = grammar.filter(g => g.level === level);
    if (starter && level === "N5") {
      const initial = planStarter(words, items, starter, chapters);
      const byId = new Map(words.map(w => [w.id, w]));
      for (const u of initial) for (const id of u.newWordIds) {
        tu.set(id, u.index);
        for (const c of byId.get(id).w) if (KANJI.test(c)) taughtKanji.add(c);
      }
      units.push(...initial);
      continue;
    }
    let pending = words.filter(w => w.level === level).map(w => ({
      w, tags: wordTopics(w), band: Math.floor(w.difficulty / 10), hits: freq.get(w.id),
    }));
    const total = Math.max(Math.ceil(items.length / CONFIG.grammarPerUnit), Math.ceil(pending.length / CONFIG.wordsPerUnit));
    const lessons = Array.from({ length: total }, (_, i) => {
      const ref = chapters?.get(units.length + i + 1);
      if (chapters && ref?.stage.jlptMap.primary !== level) throw Error(level + " 篇章与排课范围不符");
      return ref?.chapter;
    });
    const pacing = spreadGrammar(items, lessons);
    pending.sort((a, b) => Math.round(a.w.difficulty / 20) - Math.round(b.w.difficulty / 20)
      || b.hits - a.hits || a.w.difficulty - b.w.difficulty || (a.w.freqRank ?? 1e9) - (b.w.freqRank ?? 1e9));
    for (const [i, chapter] of lessons.entries()) {
      const index = units.length + 1;
      if (i === 0) {
        pending.sort((a, b) => a.band - b.band || b.hits - a.hits || a.w.difficulty - b.w.difficulty);
        let remaining = pending.length;
        const quotas = lessons.slice(i).map((_, j) => {
          const size = Math.ceil(remaining / (total - i - j));
          remaining -= size;
          return size;
        });
        pending = cluster(pending, lessons.slice(i), quotas);
      }
      const quota = Math.min(CONFIG.wordsPerUnit, Math.ceil(pending.length / (total - i)));
      const newWordIds = [];
      const fresh = new Set();
      pending = pending.filter(({ w }) => {
        if (newWordIds.length >= quota) return true;
        if (stage <= 2) {
          const chars = new Set([...w.w].filter(c => KANJI.test(c) && !taughtKanji.has(c)));
          if (fresh.size + chars.size > CONFIG.kanjiPerUnit) return true;
          for (const c of chars) { fresh.add(c); taughtKanji.add(c); }
        }
        newWordIds.push(w.id);
        tu.set(w.id, index);
        return false;
      });
      const g = pacing[i];
      units.push({
        index, id: "u" + String(index).padStart(3, "0"), stage, level,
        chapterId: chapter?.id, grammar: g.map(x => x.id), grammarPatterns: g.map(x => x.pattern),
        newWordIds, sentences: [],
      });
    }
  }
  return { units, tu };
}

function collectSentences(words, extra, units, tu) {
  const segment = buildSegmenter(words);
  const seen = new Set(units.flatMap(u => u.sentences.map(s => s.ja)));
  // 候选池：牌组自带例句 + corpus-extra.json（Tatoeba）
  const candidates = [];
  for (const w of words) for (const s of w.sentences) candidates.push({ ...s, ownerId: w.id, src: "deck" });
  for (const s of extra) {
    candidates.push({ ja: s.ja, ruby: s.ruby, zh: s.zh, audio: null, ownerId: null, src: "tatoeba" });
  }
  const dropped = { tooLong: 0, hasUnassignedWord: 0, duplicate: 0, beyondCurriculum: 0 };
  const accepted = [];

  for (const s of candidates) {
    if (seen.has(s.ja)) { dropped.duplicate++; continue; }
    seen.add(s.ja);

    const toks = segment(s.ja);
    const wordToks = toks.filter((t) => t.kind === "word");
    if (!wordToks.length) { dropped.hasUnassignedWord++; continue; }
    if (wordToks.some((t) => !tu.has(t.id))) { dropped.hasUnassignedWord++; continue; }

    const requiredUnit = Math.max(...wordToks.map((t) => tu.get(t.id)));
    const unit = units[requiredUnit - 1];
    if (!unit) { dropped.beyondCurriculum++; continue; }
    const len = [...s.ja].length;
    if (len > (CONFIG.maxSentenceLen[unit.stage] ?? 30)) { dropped.tooLong++; continue; }
    if (len < CONFIG.minSentenceLen) { dropped.tooShort = (dropped.tooShort || 0) + 1; continue; }

    accepted.push({
      req: requiredUnit,
      sentence: {
        ja: s.ja,
        ruby: s.ruby,
        zh: s.zh,
        audio: s.audio,
        ownerId: s.ownerId,
        wordIds: [...new Set(wordToks.map((t) => t.id))],
        src: s.src,
        len,
      },
    });
  }
  return { accepted, dropped };
}

function assignSentences(units, tu, accepted) {
  // 贪心集合覆盖：每单元从"已经可用"的句子里挑，优先覆盖"还没在任何后置课里出现过的已学词"。
  // 这一步直接优化 R4（螺旋复现），而不是单纯按 req 排队。
  const buckets = new Map();
  for (const c of accepted) {
    const arr = buckets.get(c.req) ?? [];
    arr.push(c);
    buckets.set(c.req, arr);
  }

  const reviewed = new Set();   // 已经在"教会之后的课"里出现过的词
  // 待选池保留尚未入选的旧句，按首次可用课号追加新句，保持同分时的原顺序。
  let pool = [];
  for (const unit of units) {
    const k = unit.index;
    pool.push(...(buckets.get(k) ?? []));
    for (const s of unit.sentences) {
      for (const id of s.wordIds) if (tu.get(id) < k) reviewed.add(id);
    }
    if (!pool.length || (unit.lesson && k <= 10)) continue;

    const score = (c) => {
      const s2 = c.sentence;
      let review = 0, fresh = 0;
      for (const id of s2.wordIds) {
        const t = tu.get(id);
        if (t === undefined) continue;
        if (t === k) fresh++;
        else if (!reviewed.has(id)) review++;
      }
      // 教学句（含本课新词）只留少量；主力是"能复习旧词"的句子
      const teaching = fresh > 0 ? -fresh * 4 : 0;

      return { c, fresh, review, score: review * 3 + teaching - s2.len * 0.02 };
    };
    const scored = pool.map(score);
    const takeList = [];
    const picked = new Set();

    // ① 先补教学句（最多 3 句）
    const teach = scored.filter((x) => x.fresh > 0).sort((x, y) => y.fresh - x.fresh || x.c.sentence.len - y.c.sentence.len);
    for (const x of teach) {
      if (takeList.length >= 3) break;
      takeList.push(x);
      picked.add(x.c.sentence.ja);
    }
    // ② 其余按复习价值填满
    const rest = scored.filter((x) => !picked.has(x.c.sentence.ja)).sort((x, y) => y.score - x.score);
    for (const x of rest) {
      if (unit.sentences.length + takeList.length >= CONFIG.targetSentencesPerUnit) break;
      takeList.push(x);
      picked.add(x.c.sentence.ja);
    }

    unit.sentences.push(...takeList.map(x => x.c.sentence));
    for (const { c } of takeList) {
      for (const id of c.sentence.wordIds) if ((tu.get(id) ?? Infinity) < k) reviewed.add(id);
    }
    pool = pool.filter(c => !picked.has(c.sentence.ja));
  }
  return pool.length;
}

function summarize(units, tu, dropped, byId) {
  const flat = units.flatMap((u) => u.sentences);
  const byLevel = {};
  for (const lv of CONFIG.levels) {
    const us = units.filter((u) => u.level === lv);
    byLevel[lv] = {
      units: us.length,
      sentences: us.reduce((n, u) => n + u.sentences.length, 0),
      emptyUnits: us.filter((u) => u.sentences.length === 0).map((u) => u.id),
      thinUnits: us.filter((u) => u.sentences.length > 0 && u.sentences.length < 3).length,
      avgSentences: +(us.reduce((n, u) => n + u.sentences.length, 0) / (us.length || 1)).toFixed(2),
    };
  }

  return {
    config: CONFIG,
    units: units.length,
    wordsTaught: tu.size,
    sentences: {
      placed: flat.length,
      unique: new Set(flat.map((s) => s.ja)).length,
      rejected: dropped,
      perUnitAvg: +(flat.length / units.length).toFixed(2),
    },
    byLevel,
    // 复现：每个词被教的单元之后，它还在多少课里作为句中词出现
    spiral: (() => {
      const appear = new Map();
      for (const u of units) for (const s of u.sentences) for (const id of s.wordIds) {
        const arr = appear.get(id) ?? [];
        arr.push(u.index);
        appear.set(id, arr);
      }
      let later = 0, none = 0;
      for (const [id, unitIdx] of tu) {
        const laterCount = (appear.get(id) ?? []).filter((i) => i > unitIdx).length;
        if (laterCount > 0) later++;
        else none++;
      }
      return { wordsWithLaterReview: later, wordsWithout: none, rate: `${((later / tu.size) * 100).toFixed(1)}%` };
    })(),
    samples: units.slice(0, 3).map((u) => ({
      id: u.id,
      level: u.level,
      grammar: u.grammarPatterns,
      words: u.newWordIds.slice(0, 6).map((id) => byId.get(id).w),
      sentences: u.sentences.slice(0, 3).map((s) => ({ ja: s.ja, zh: s.zh, len: s.len })),
    })),
  };
}
