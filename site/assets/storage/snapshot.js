import { idbTransaction } from "./database.js";

// 直接读写本机记录，不依赖导入备份时才需要的剧情校验表。
export async function exportProgress() {
  const [cards, units] = await idbTransaction(["cards", "units"], "readonly",
    (tx) => Promise.all([tx.all("cards"), tx.all("units")]));
  return JSON.stringify({ version: 2, exportedAt: new Date().toISOString(), units, cards }, null, 1);
}

export async function clearProgress() {
  /** @type {import("./database.js").StoreName[]} */
  const stores = ["cards", "units", "logs"];
  await idbTransaction(stores, "readwrite", (tx) => {
    for (const store of stores) tx.clear(store);
  });
}
