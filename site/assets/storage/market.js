import { idbGet, idbTransaction } from "./database.js";
import { changeOrder, validOrders } from "../domain/market.js";

export const MARKET_KEY = "journal:market:1";
export function validTrip(row) {
  return ["solo", "guide"].includes(row.mode) && validOrders(row.orders);
}

function trip(row) {
  if (!row) return { mode: null, orders: {} };
  if (!validTrip(row)) throw Error("无法读取商店街手账。");
  return { mode: row.mode, orders: row.orders };
}

export async function readTrip() {
  return trip(await idbGet("units", MARKET_KEY));
}

// 多个标签页也在写事务中取最新账本，避免用过期余额覆盖其他站点的订单。
export function saveTrip({ mode = null, id = null, choice = null, previous = null }) {
  return idbTransaction("units", "readwrite", async tx => {
    const prev = trip(await tx.get("units", MARKET_KEY));
    if (previous && (id === "u029" || id === "u030") &&
        (prev.orders.u029 !== previous.u029 || prev.orders.u030 !== previous.u030)) {
      throw Error("小票已变化，请刷新页面后再试。");
    }
    const orders = id ? changeOrder(prev.orders, id, choice) : prev.orders;
    const next = { mode: mode ?? prev.mode ?? "solo", orders };
    if (!validTrip(next)) throw Error("手账内容不正确。");
    tx.put("units", { ...next, id: MARKET_KEY, at: new Date().toISOString() });
    return next;
  });
}
