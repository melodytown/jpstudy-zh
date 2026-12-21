import { buildQueue, NEW_PER_SESSION } from "./queue.js";
import { idbAll, idbTransaction } from "../../storage/database.js";
import { schedule } from "./scheduler.js";

/**
 * @typedef {object} CardRow
 * @property {string} id
 * @property {string} unitId
 * @property {ReturnType<typeof import("./scheduler.js").createEmptyCard>} card
 * @property {string} addedAt
 * @property {string} [lastReview]
 */

/** @returns {Promise<CardRow[]>} */
export async function allCards() {
  return idbAll("cards");
}

export async function dueCards(now = new Date()) {
  return (await allCards()).filter(row => isDue(row, now)).sort(byDue);
}

const isDue = (row, now) => row.card.state !== 0 && new Date(row.card.due) <= now;
const byDue = (a, b) => new Date(a.card.due).getTime() - new Date(b.card.due).getTime();

export async function newCards() {
  const cards = await allCards();
  return cards.filter((c) => c.card.state === 0 /* New */);
}

/** @param {CardRow} cardRow @param {import("../../../vendor/ts-fsrs.js").Grade} rating */
export async function rate(cardRow, rating) {
  const now = new Date();
  const { card, log } = schedule(cardRow.card, rating, now);
  await idbTransaction(["cards", "logs"], "readwrite", (tx) => {
    tx.put("cards", { ...cardRow, card, lastReview: now.toISOString() });
    tx.put("logs", { wordId: cardRow.id, rating, at: now.toISOString(), log });
  });
  return card;
}

// 一次导航只读一次卡片。仅在进入复习时收集队列，其他页面只保留计数。
export async function cardSummary(forReview = false) {
  const rows = await allCards();
  const learned = new Set(rows.filter(r => r.card.state !== 0).map(r => r.id));
  return { ...summarizeCards(rows, forReview), learned };
}

/** @param {CardRow[]} cards */
export function summarizeCards(cards, forReview = false, now = new Date()) {
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dueRows = [], freshRows = [];
  let fresh = 0, due = 0, reviewedToday = 0;
  for (const row of cards) {
    if (row.card.state === 0) {
      fresh++;
      if (forReview && freshRows.length < NEW_PER_SESSION) freshRows.push(row);
    } else if (isDue(row, now)) {
      due++;
      if (forReview) dueRows.push(row);
    }
    if (row.lastReview && new Date(row.lastReview) >= dayStart) reviewedToday++;
  }
  return {
    stats: { total: cards.length, due, fresh, learned: cards.length - fresh, reviewedToday },
    queue: forReview ? buildQueue(dueRows.sort(byDue), freshRows) : [],
  };
}

export async function stats() {
  return (await cardSummary()).stats;
}
