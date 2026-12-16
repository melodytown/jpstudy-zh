import { idbAll, idbPut, idbTransaction } from "../storage/database.js";
import { createEmptyCard } from "./review/scheduler.js";
import { checkin, summarizeCheckins } from "./checkin.js";
import { PASS_SCORE } from "./exercise.js";

/** @param {string} unitId @param {string[]} wordIds */
export async function ensureUnitCards(unitId, wordIds) {
  return idbTransaction(["cards", "units"], "readwrite", async (tx) => {
    if (await tx.get("units", unitId)) return { added: 0, existed: true, checkedIn: false };
    const now = new Date();
    let added = 0;
    for (const id of wordIds) {
      // 排课变更或合并备份后，已有词保留原来的复习状态。
      if (await tx.get("cards", id)) continue;
      tx.put("cards", { id, unitId, card: createEmptyCard(now), addedAt: now.toISOString() });
      added++;
    }
    tx.put("units", { id: unitId, doneAt: now.toISOString() });
    const { created } = await checkin(tx, true, now);
    return { added, existed: false, checkedIn: created };
  });
}

export async function completedUnits() {
  return completedFrom(await idbAll("units"));
}

function completedFrom(rows) {
  return new Set(rows.filter((r) => r.doneAt).map((r) => r.id));
}

export const progressKey = (unitId) => `progress:${unitId}`;
export const taskKey = (unitId) => `task:${unitId}`;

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
export async function unitProgress() {
  return progressFrom(await idbAll("units"));
}

export async function courseSummary() {
  const rows = await idbAll("units");
  return { done: completedFrom(rows), prog: progressFrom(rows), ci: summarizeCheckins(rows) };
}

// 课程详情只需本课的完成、练习与任务记录。
export async function progressForUnit(id) {
  const rows = await idbTransaction("units", "readonly", tx =>
    Promise.all([id, progressKey(id), taskKey(id)].map(key => tx.get("units", key))));
  return progressFrom(rows.filter(Boolean)).get(id) ?? {};
}

function progressFrom(rows) {
  const map = new Map();
  const get = (id) => {
    if (!map.has(id)) map.set(id, {});
    return map.get(id);
  };
  for (const r of rows) {
    if (r.doneAt) get(r.id).done = true;
    else if (r.unitId && r.id === progressKey(r.unitId)) {
      Object.assign(get(r.unitId), { best: r.best, attempts: r.attempts, lastScore: r.lastScore, passed: r.passed });
    } else if (r.unitId && r.id === taskKey(r.unitId)) {
      Object.assign(get(r.unitId), { taskDone: r.taskDone });
    }
  }
  return map;
}
