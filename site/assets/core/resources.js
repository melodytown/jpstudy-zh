import { localizeData } from "../chinese.js";

const shared = new Map();
const units = new Map();
const pending = new Map();
const UNIT_LIMIT = 32;

export async function getJSON(url) {
  const cache = /\/units\/u\d+\.json$/.test(url) ? units : shared;
  if (cache.has(url)) {
    const data = cache.get(url);
    if (cache === units) {
      units.delete(url);
      units.set(url, data);
    }
    return data;
  }
  if (pending.has(url)) return pending.get(url);
  const request = fetch(url).then(async response => {
    if (!response.ok) throw new Error(`${url} ${response.status}`);
    const data = localizeData(url, await response.json());
    cache.set(url, data);
    // 只淘汰内存中最久未访问的课程，不触碰离线缓存或进行中的请求。
    if (units.size > UNIT_LIMIT) units.delete(units.keys().next().value);
    return data;
  }).finally(() => pending.delete(url));
  pending.set(url, request);
  return request;
}
