import { idbGet, idbTransaction } from "./database.js";
import { changeTown, validTown } from "../domain/aoba.js";

export const TOWN_KEY = "journal:aoba:1";

function state(row) {
  if (!row) return { visits: {}, room: {} };
  if (!validTown(row)) throw Error("无法读取青叶町记录");
  return { visits: row.visits, room: row.room, ...(row.episode && { episode: row.episode }),
    ...(row.finale && { finale: row.finale }) };
}

export async function readTown() {
  return state(await idbGet("units", TOWN_KEY));
}

// 房间调整和搬家任务都以事务内的最新记录为基础，只更新本次选择。
export function saveTown(visit, room = {}) {
  return idbTransaction("units", "readwrite", async tx => {
    const previous = state(await tx.get("units", TOWN_KEY));
    const next = changeTown(previous, visit, room);
    tx.put("units", { ...next, id: TOWN_KEY, at: new Date().toISOString() });
    return next;
  });
}
