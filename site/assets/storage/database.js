/** @typedef {"cards" | "units" | "logs"} StoreName */
/**
 * @typedef {object} Transaction
 * @property {(store: StoreName, key: IDBValidKey) => Promise<any>} get
 * @property {(store: StoreName) => Promise<any[]>} all
 * @property {(store: StoreName, row: object) => IDBRequest<IDBValidKey>} put
 * @property {(store: StoreName) => void} clear
 */

const DB_NAME = "jpstudy";
/** @type {Promise<IDBDatabase> | null} */
let dbp = null;
export function db() {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const d = req.result;
      if (!d.objectStoreNames.contains("cards")) d.createObjectStore("cards", { keyPath: "id" });
      if (!d.objectStoreNames.contains("units")) d.createObjectStore("units", { keyPath: "id" });
      if (!d.objectStoreNames.contains("logs")) d.createObjectStore("logs", { keyPath: "k", autoIncrement: true });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbp;
}

function readRequest(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

// 回调内只等待此事务的读取操作，不穿插网络或定时器。所有写入以事务提交为准。
/**
 * @template T
 * @param {StoreName | StoreName[]} stores
 * @param {IDBTransactionMode} mode
 * @param {(tx: Transaction) => T | Promise<T>} run
 * @returns {Promise<T>}
 */
export async function idbTransaction(stores, mode, run) {
  const d = await db();
  const tx = d.transaction(stores, mode);
  /** @type {Promise<void>} */
  const committed = new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error("学习数据事务已取消"));
  });
  let result;
  try {
    result = await run({
      get: (store, key) => readRequest(tx.objectStore(store).get(key)),
      all: (store) => readRequest(tx.objectStore(store).getAll()),
      put: (store, row) => tx.objectStore(store).put(row),
      clear: (store) => { tx.objectStore(store).clear(); },
    });
  } catch (error) {
    // 同步异常（例如 put 抛出 DataError）不会自动撤销已排队的写入。
    try { tx.abort(); } catch { /* 读取失败可能已经触发自动回滚 */ }
    await committed.catch(() => {});
    throw error;
  }
  await committed;
  return result;
}

/** @param {StoreName} store */
export function idbAll(store) {
  return idbTransaction(store, "readonly", (tx) => tx.all(store));
}

/** @param {StoreName} store @param {IDBValidKey} key */
export function idbGet(store, key) {
  return idbTransaction(store, "readonly", (tx) => tx.get(store, key));
}

/** @param {StoreName} store */
export async function idbPut(store, value) {
  const request = await idbTransaction(store, "readwrite", (tx) => tx.put(store, value));
  return request.result;
}

/** @param {StoreName} store @param {object[]} values */
export function idbBulkPut(store, values) {
  return idbTransaction(store, "readwrite", (tx) => {
    for (const value of values) tx.put(store, value);
    return true;
  });
}

/** @param {StoreName} store */
export function idbClear(store) {
  return idbTransaction(store, "readwrite", (tx) => {
    tx.clear(store);
    return true;
  });
}
