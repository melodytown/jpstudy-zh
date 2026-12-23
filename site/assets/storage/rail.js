import { idbGet, idbTransaction } from "./database.js";
import { validJourney } from "../domain/rail.js";

export const RAIL_KEY = "journal:rail:1";

function entries(row) {
  if (!row) return {};
  if (!validJourney(row.entries)) throw Error("行程记录无效");
  return row.entries;
}

export async function readJourney() {
  return entries(await idbGet("units", RAIL_KEY));
}

// 和其他课的记录在同一事务里合并。改选只替换本站，不创建重复车票。
export function saveStop(id, choice) {
  return idbTransaction("units", "readwrite", async tx => {
    const previous = entries(await tx.get("units", RAIL_KEY));
    const next = { ...previous, [id]: choice };
    if (!validJourney(next)) throw Error("无效的行程选择");
    tx.put("units", { id: RAIL_KEY, entries: next, at: new Date().toISOString() });
    return next;
  });
}
