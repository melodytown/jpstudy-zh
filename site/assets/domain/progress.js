import { getJSON } from "../core/resources.js";
import { cardSummary } from "./review/cards.js";
import { idbAll, idbPut, idbTransaction } from "../storage/database.js";
import { createEmptyCard } from "./review/scheduler.js";
import { checkin, summarizeCheckins } from "./checkin.js";
import { PASS_SCORE } from "./exercise.js";

/** @param {string} unitId @param {string[]} wordIds */
export async function ensureUnitCards(unitId, wordIds) {
  return idbTransaction(["cards", "units"], "readwrite", async (tx) => {
    if (await tx.get("units", doneKey(unitId))) return { added: 0, existed: true, checkedIn: false };
    const now = new Date();
    let added = 0;
    for (const id of wordIds) {
      // 排课变更或合并备份后，已有词保留原来的复习状态。
      if (await tx.get("cards", id)) continue;
      tx.put("cards", { id, unitId, card: createEmptyCard(now), addedAt: now.toISOString() });
      added++;
    }
    tx.put("units", { id: doneKey(unitId), doneAt: now.toISOString() });
    const { created } = await checkin(tx, true, now);
    return { added, existed: false, checkedIn: created };
  });
}

// 保留旧记录供备份。只有五十音沿用原课号，其余完成、分数和任务独立记账。
// 前两幕重排过词表，旧预览的同号课不能代替新对话课。
const doneKey = id => id === "u000" ? id :
  (Number(id.slice(1)) <= 41 ? "dialogue:" : "v2:") + id;
export const progressKey = unitId => "progress:" + doneKey(unitId);
export const taskKey = unitId => "task:" + doneKey(unitId);

/** @param {string} unitId @param {number} pct */
export async function saveScore(unitId, pct) {
  return idbTransaction("units", "readwrite", async (tx) => {
    const id = progressKey(unitId);
    const prev = (await tx.get("units", id)) ?? { id, unitId };
    prev.attempts = (prev.attempts ?? 0) + 1;
    prev.lastScore = pct;
    prev.best = Math.max(prev.best ?? 0, pct);
    prev.passed = !!(prev.passed || pct >= PASS_SCORE);
    prev.at = new Date().toISOString();
    tx.put("units", prev);
    return prev;
  });
}

export async function markTask(unitId, done = true) {
  await idbPut("units", { id: taskKey(unitId), unitId, taskDone: done, at: new Date().toISOString() });
}

/** 单元进度表：id → { done, best, attempts, lastScore, passed, taskDone } */
export async function unitProgress(summary) {
  return (await courseSummary(summary)).prog;
}

export async function completedUnits(summary) {
  return (await courseSummary(summary)).done;
}

// 旧版课号对应的内容已改变。只按实际复习过的 word.id 反推，空词表不能自动完成。
export function withCoverage(record, unit, learned) {
  const known = unit.wordIds.filter(id => learned.has(id)).length;
  const inferred = !record.done && known > 0 && known === unit.wordIds.length;
  return { ...record, known, inferred, done: !!record.done || inferred };
}

export async function courseSummary(summary) {
  const [index, rows, cards] = await Promise.all([
    getJSON("data/index.json"), idbAll("units"), summary ?? cardSummary(),
  ]);
  const prog = progressFrom(rows);
  const done = new Set();
  for (const u of index) {
    const state = withCoverage(prog.get(u.id) ?? {}, u, cards.learned);
    if (state.done) done.add(u.id);
    if (state.known || state.done || prog.has(u.id)) prog.set(u.id, state);
  }
  return { index, done, prog, ci: summarizeCheckins(rows), ...cards };
}

// 详情只查询本课三条记录，与导航共用本次的卡片统计。
export async function progressForUnit(id, summary) {
  const [rows, index, cards] = await Promise.all([
    idbTransaction("units", "readonly", tx =>
      Promise.all([doneKey(id), progressKey(id), taskKey(id)].map(key => tx.get("units", key)))),
    getJSON("data/index.json"), summary ?? cardSummary(),
  ]);
  const record = progressFrom(rows.filter(Boolean)).get(id) ?? {};
  return withCoverage(record, index.find(u => u.id === id), cards.learned);
}

function progressFrom(rows) {
  const map = new Map();
  const get = (id) => {
    if (!map.has(id)) map.set(id, {});
    return map.get(id);
  };
  for (const r of rows) {
    const id = r.id.replace(/^(?:v2|dialogue):/, "");
    if (r.doneAt && r.id === doneKey(id)) get(id).done = true;
    else if (r.unitId && r.id === progressKey(r.unitId)) {
      Object.assign(get(r.unitId), { best: r.best, attempts: r.attempts, lastScore: r.lastScore, passed: r.passed });
    } else if (r.unitId && r.id === taskKey(r.unitId)) {
      Object.assign(get(r.unitId), { taskDone: r.taskDone });
    }
  }
  return map;
}
