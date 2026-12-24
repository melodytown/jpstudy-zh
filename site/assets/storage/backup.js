import { TOWN_KEY } from "./aoba.js";
import { validTown } from "../domain/aoba.js";
import { RAIL_KEY } from "./rail.js";
import { validJourney } from "../domain/rail.js";
import { MARKET_KEY, validTrip } from "./market.js";
import { JOURNAL_KEY, validNotes } from "./journal.js";
import { idbTransaction } from "./database.js";
import { CHECKIN_PREFIX } from "../domain/checkin.js";
import { progressKey, taskKey } from "../domain/progress.js";
import { PASS_SCORE } from "../domain/exercise.js";

export async function exportProgress() {
  const [cards, units] = await idbTransaction(["cards", "units"], "readonly",
    (tx) => Promise.all([tx.all("cards"), tx.all("units")]));
  return JSON.stringify({ version: 2, exportedAt: new Date().toISOString(), units, cards }, null, 1);
}

// v2 保留旧版记录，仍然只包含 cards 和 units。整份备份验证完成后才开启写事务。
function validTime(value) {
  return typeof value === "string" && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString() === value;
}
const validUnit = (id) => typeof id === "string" && /^u\d{3,}$/.test(id);
const count = (n) => Number.isSafeInteger(n) && n >= 0;
const score = (n) => count(n) && n <= 100;

function validCard(row) {
  const c = row?.card;
  return typeof row?.id === "string" && /^[a-f0-9]{10}$/.test(row.id)
    && validUnit(row.unitId) && validTime(row.addedAt)
    && validTime(c?.due) && [0, 1, 2, 3].includes(c.state)
    && Number.isFinite(c.stability) && c.stability >= 0
    && Number.isFinite(c.difficulty) && c.difficulty >= 0 && c.difficulty <= 10
    && count(c.scheduled_days) && count(c.learning_steps) && count(c.reps) && count(c.lapses)
    && (c.state === 0
      ? c.reps === 0 && c.last_review == null && row.lastReview == null
      : c.reps > 0 && validTime(c.last_review) && validTime(row.lastReview));
}

function validProgress(row) {
  if (typeof row?.id !== "string") return false;
  if (/^(?:(?:v2|dialogue):)?u\d{3,}$/.test(row.id)) return validTime(row.doneAt);
  if (!validTime(row.at) || row.doneAt != null) return false;
  if (row.id === TOWN_KEY) return validTown(row);
  if (row.id === RAIL_KEY) return validJourney(row.entries);
  if (row.id === MARKET_KEY) return validTrip(row);
  if (row.id === JOURNAL_KEY) return validNotes(row.notes);
  if (row.id.startsWith(CHECKIN_PREFIX)) {
    const date = row.id.slice(CHECKIN_PREFIX.length);
    return validTime(date + "T00:00:00.000Z") && typeof row.auto === "boolean";
  }
  if (/^challenge:c\d{2}$/.test(row.id)) {
    const cid = row.id.slice("challenge:".length);
    return row.chapterId === cid && count(row.attempts) && row.attempts > 0
      && score(row.lastScore) && score(row.best) && row.best >= row.lastScore
      && row.passed === (row.best >= PASS_SCORE)
      && (row.passed ? validTime(row.stampedAt) : row.stampedAt == null);
  }
  if (!validUnit(row.unitId)) return false;
  if (row.id === taskKey(row.unitId) || row.id === "task:" + row.unitId || row.id === "task:v2:" + row.unitId) return typeof row.taskDone === "boolean";
  return (row.id === progressKey(row.unitId) || row.id === "progress:" + row.unitId || row.id === "progress:v2:" + row.unitId) && count(row.attempts) && row.attempts > 0
    && score(row.lastScore) && score(row.best) && row.best >= row.lastScore
    && row.passed === (row.best >= PASS_SCORE);
}

function validateRows(rows, label, valid) {
  if (!Array.isArray(rows)) throw new Error(`备份缺少有效的${label}列表`);
  const ids = new Set();
  for (const [i, row] of rows.entries()) {
    if (!valid(row)) throw new Error(`第 ${i + 1} 条${label}格式错误`);
    if (ids.has(row.id)) throw new Error(`第 ${i + 1} 条${label}编号重复`);
    ids.add(row.id);
  }
}

export async function importProgress(text) {
  const data = JSON.parse(text);
  if (![1, 2].includes(data?.version)) throw new Error("不支持此备份版本，请选择 jpstudy 导出的 v1 或 v2 进度文件");
  validateRows(data.cards, "卡片", validCard);
  validateRows(data.units, "学习记录", validProgress);
  await idbTransaction(["cards", "units"], "readwrite", (tx) => {
    for (const row of data.cards) tx.put("cards", row);
    for (const row of data.units) tx.put("units", row);
  });
  return data.cards.length;
}

export async function clearProgress() {
  /** @type {import("./database.js").StoreName[]} */
  const stores = ["cards", "units", "logs"];
  await idbTransaction(stores, "readwrite", (tx) => {
    for (const store of stores) tx.clear(store);
  });
}
