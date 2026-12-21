import { getJSON } from "../core/resources.js";
import { courseSummary } from "./progress.js";

export const GOAL_ROUTES = [
  { id: "all", label: "全部旅程", endStage: 9, desc: "从五十音到全词表通关" },
  { id: "travel", label: "7 天自由行", endStage: 2, desc: "点餐、问路、换乘与购物不求人" },
  { id: "daily", label: "在日日常定居", endStage: 5, desc: "独立处理手续、日常交流与轻度办公" },
  { id: "media", label: "追番与游戏", endStage: 6, desc: "生肉追番、游戏与长篇阅读进入舒适区" },
  { id: "career", label: "留学与就职", endStage: 7, desc: "商务敬语、会议汇报与社会新闻阅读" },
];

export const stageName = s => "第" + "一二三四五六七八九"[s.order - 1] + "幕 · " + s.name;
export const lessonTitle = u => u.keyLine && (u.level === "N5" || u.level === "N4") ? u.scene : u.scene + " · " + (u.g.join(" / ") || u.reviewPattern || u.first);
export const percent = (value, total) => total ? Math.floor(100 * value / total) : 0;

export function goalSummary(groups, goalId) {
  const route = GOAL_ROUTES.find(r => r.id === goalId) ?? GOAL_ROUTES[0];
  const included = groups.filter(s => s.order <= route.endStage);
  const units = included.flatMap(s => s.units);
  const finished = included.reduce((sum, s) => sum + s.finished, 0);
  const chapters = included.flatMap(s => s.chapters);
  const stamped = chapters.filter(c => c.stamped).length;
  return {
    route, endStage: included.at(-1), total: units.length, finished,
    left: units.length - finished, pct: percent(finished, units.length),
    stamped, totalStamps: chapters.length,
  };
}

export function milestones(stages, { index, done, challenges }) {
  const groups = stages.map(stage => {
    const chapters = stage.chapters.map(c => {
      const units = index.filter(u => u.chapterId === c.id);
      const finished = units.filter(u => done.has(u.id)).length;
      const challenge = challenges?.get(c.id) ?? null;
      return {
        ...c, stamp: c.stamp ?? stage.stamp, units, finished,
        left: units.length - finished, challenge, stamped: !!challenge?.passed,
      };
    });
    const units = chapters.flatMap(c => c.units);
    const finished = chapters.reduce((sum, c) => sum + c.finished, 0);
    const stamped = chapters.filter(c => c.stamped).length;
    const current = chapters.find(c => c.left) ?? chapters.at(-1);
    return { ...stage, chapters, units, finished, stamped, current, pct: percent(finished, units.length) };
  });
  const current = groups.find(s => s.pct < 100) ?? groups.at(-1);
  const next = index.find(u => !done.has(u.id));
  const stampedTotal = groups.reduce((sum, s) => sum + s.stamped, 0);
  return { groups, current, next, stampedTotal };
}

export async function journey(summary) {
  const [stats, { stages }] = await Promise.all([courseSummary(summary), getJSON("data/curriculum-stages.json")]);
  return { ...stats, ...milestones(stages, stats) };
}

export function examProgress({ index, prog }) {
  return ["N5", "N4", "N3", "N2", "N1"].map(level => {
    const units = index.filter(u => u.level === level);
    let words = 0, known = 0, grammar = 0, covered = 0, passed = 0;
    for (const u of units) {
      const state = prog.get(u.id);
      words += u.wc;
      known += state?.known ?? 0;
      if (state?.passed) passed++;
      if (u.id === "u000") continue;
      grammar += u.g.length;
      if (state?.done && !state.inferred) covered += u.g.length;
    }
    return { level, units, words, known, grammar, covered, passed };
  });
}

// 词频排名仅作权重。按主题和难度筛选样本，不把代理指标当作听懂率。
export function mediaCoverage(words, learned) {
  return [
    { name: "漫画与动画", topics: ["文娱媒体", "社交情感"], min: 2 },
    { name: "日常剧", topics: ["居住", "社交情感", "职场商务"], min: 2 },
    { name: "简明新闻", topics: ["社会时政", "交通", "医疗"], min: 3 },
    { name: "综合新闻", topics: ["社会时政", "职场商务"], min: 1 },
  ].map(({ name, topics, min }) => {
    let all = 0, known = 0;
    for (const w of words) {
      if (Number(w.l[1]) < min || !w.topics.some(t => topics.includes(t))) continue;
      const weight = 1 / Math.sqrt(w.rank || (w.l === "N5" ? 500 : 1500));
      all += weight;
      if (learned.has(w.i)) known += weight;
    }
    return { name, pct: percent(known, all) };
  });
}
