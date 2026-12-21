import { getJSON } from "../core/resources.js";
import { courseSummary } from "./progress.js";

export const stageName = s => "第" + "一二三四五六七八九"[s.order - 1] + "幕 · " + s.name;
export const lessonTitle = u => u.keyLine && (u.level === "N5" || u.level === "N4") ? u.scene : u.scene + " · " + (u.g.join(" / ") || u.reviewPattern || u.first);
export const percent = (value, total) => total ? Math.floor(100 * value / total) : 0;

export function milestones(stages, { index, done }) {
  const groups = stages.map(stage => {
    const chapters = stage.chapters.map(c => {
      const units = index.filter(u => u.chapterId === c.id);
      const finished = units.filter(u => done.has(u.id)).length;
      return { ...c, units, finished, left: units.length - finished };
    });
    const units = chapters.flatMap(c => c.units);
    const finished = chapters.reduce((sum, c) => sum + c.finished, 0);
    const current = chapters.find(c => c.left) ?? chapters.at(-1);
    return { ...stage, chapters, units, finished, current, pct: percent(finished, units.length) };
  });
  const current = groups.find(s => s.pct < 100) ?? groups.at(-1);
  const next = index.find(u => !done.has(u.id));
  return { groups, current, next };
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
