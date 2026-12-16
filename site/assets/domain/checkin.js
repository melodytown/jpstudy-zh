import { idbAll, idbTransaction } from "../storage/database.js";
import { dayStr } from "../core/date.js";

export const CHECKIN_PREFIX = "checkin:";
const checkinKey = d => CHECKIN_PREFIX + d;

/** 盖今日的章（幂等）。auto=true 表示由「完成一课」自动触发。*/
export async function checkinToday(auto = false) {
  return idbTransaction("units", "readwrite", (tx) => checkin(tx, auto, new Date()));
}

/** @param {import("../storage/database.js").Transaction} tx */
export async function checkin(tx, auto, now) {
  const key = checkinKey(dayStr(now));
  const prev = await tx.get("units", key);
  if (prev) return { created: false, record: prev };
  const record = { id: key, at: now.toISOString(), auto };
  tx.put("units", record);
  return { created: true, record };
}

/** 印章卡状态：今日是否已打卡、连续/最长天数、本周 7 格、本月与累计 */
export async function checkinState() {
  return summarizeCheckins(await idbAll("units"));
}

/** @param {{id:string}[]} rows */
export function summarizeCheckins(rows, now = new Date()) {
  const done = new Set(rows.filter(r => r.id.startsWith(CHECKIN_PREFIX))
    .map(r => r.id.slice(CHECKIN_PREFIX.length)));
  const today = dayStr(now);

  // 连续：从今天（未打则从昨天）往前数
  let streak = 0;
  const cur = new Date(now);
  if (!done.has(today)) cur.setDate(cur.getDate() - 1);
  while (done.has(dayStr(cur))) { streak++; cur.setDate(cur.getDate() - 1); }

  // 最长：按日期排序扫一遍
  const sorted = [...done].sort();
  let longest = 0, run = 0, prev = null;
  for (const d of sorted) {
    if (prev) {
      const p = new Date(`${prev}T00:00:00`);
      p.setDate(p.getDate() + 1);
      run = dayStr(p) === d ? run + 1 : 1;
    } else run = 1;
    longest = Math.max(longest, run);
    prev = d;
  }

  // 本周（周一起）7 格
  const week = [];
  const start = new Date(now);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const ds = dayStr(d);
    week.push({ date: ds, label: "日一二三四五六"[d.getDay()], done: done.has(ds), isToday: ds === today });
  }

  const monthCount = sorted.filter((d) => d.startsWith(today.slice(0, 7))).length;
  return { today: done.has(today), todayStr: today, streak, longest, week, monthCount, total: done.size };
}
