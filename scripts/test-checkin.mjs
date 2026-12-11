// 打卡数据层测试：内存 IndexedDB 桩驱动真实的 srs.js 打卡逻辑
// 运行：node scripts/test-checkin.mjs
const stores = new Map(); // name → Map(key → value)

function fire(fn, value) {
  const req = {};
  setTimeout(() => { Object.assign(req, value); fn(req); }, 0);
  return req;
}

function installShim() {
  globalThis.indexedDB = {
    open() {
      const req = {};
      setTimeout(() => {
        req.result = {
          objectStoreNames: { contains: (n) => stores.has(n) },
          createObjectStore(n) { stores.set(n, new Map()); },
          transaction(name) {
            const tx = {};
            const store = {
              getAll: () => fire((r) => r.onsuccess?.(), { result: [...stores.get(name).values()] }),
              get: (key) => fire((r) => r.onsuccess?.(), { result: stores.get(name).get(key) }),
              put: (value) => fire((r) => r.onsuccess?.(), { result: stores.get(name).set(value.id ?? value.k, structuredClone(value)) }),
              clear: () => fire((r) => r.onsuccess?.(), { result: stores.get(name).clear() }),
            };
            tx.objectStore = () => store;
            setTimeout(() => tx.oncomplete?.(), 5);
            return tx;
          },
        };
        req.onupgradeneeded?.();
        req.onsuccess?.({ target: req });
      }, 0);
      return req;
    },
  };
}

const dayStr = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return dayStr(d); };
const KEY = (d) => `checkin:${d}`;

let pass = 0, fail = 0;
const ok = (cond, name) => {
  if (cond) { pass++; console.log(`  ✓ ${name}`); }
  else { fail++; console.error(`  ✗ ${name}`); }
};

installShim();
const srs = await import("../site/assets/srs.js");
const { idbPut } = await import("../site/assets/lib.js");
const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));

console.log("checkinToday 幂等");
{
  const a = await srs.checkinToday(true);
  const b = await srs.checkinToday(false);
  ok(a.created === true, "首次盖章 created=true");
  ok(b.created === false, "重复盖章 created=false");
  ok(b.record.auto === true, "重复盖章不覆盖原始记录（auto 保持）");
}

console.log("checkinState 基础");
{
  const st = await srs.checkinState();
  ok(st.today === true, "today=true");
  ok(st.streak === 1, `streak=1（实际 ${st.streak}）`);
  ok(st.longest === 1, `longest=1（实际 ${st.longest}）`);
  ok(st.total === 1, `total=1（实际 ${st.total}）`);
  ok(st.week.length === 7, "week 7 格");
  ok(st.week[0].label === "一", "week 从周一开始");
  ok(st.week.some((d) => d.isToday && d.done), "今天那格 done");
  ok(st.monthCount === 1, `monthCount=1（实际 ${st.monthCount}）`);
}

console.log("连续天数累计与断签重计");
{
  await idbPut("units", { id: KEY(daysAgo(1)), at: new Date().toISOString(), auto: true });
  await idbPut("units", { id: KEY(daysAgo(2)), at: new Date().toISOString(), auto: true });
  let st = await srs.checkinState();
  ok(st.streak === 3, `昨前天也打卡 → streak=3（实际 ${st.streak}）`);
  ok(st.longest === 3, `longest=3（实际 ${st.longest}）`);

  await idbPut("units", { id: KEY(daysAgo(5)), at: new Date().toISOString() });
  await idbPut("units", { id: KEY(daysAgo(6)), at: new Date().toISOString() });
  st = await srs.checkinState();
  ok(st.streak === 3, `隔了空档 streak 仍从今天往回数 =3（实际 ${st.streak}）`);
  ok(st.longest === 3, `longest=3（实际 ${st.longest}）`);
  ok(st.total === 5, `total=5（实际 ${st.total}）`);
}

console.log("今日未打卡时 streak 数到昨天");
{
  stores.get("units").delete(KEY(dayStr()));
  const st = await srs.checkinState();
  ok(st.today === false, "today=false");
  ok(st.streak === 2, `今日未打卡 → streak 数到昨天 =2（实际 ${st.streak}）`);
}

console.log("完成一课自动盖章（ensureUnitCards）");
{
  const r1 = await srs.ensureUnitCards("U999", [9001, 9002]);
  await wait();
  ok(r1.existed === false && r1.added === 2, "首课：added=2");
  ok(r1.checkedIn === true, "首课触发自动打卡 checkedIn=true");
  const st = await srs.checkinState();
  ok(st.today === true, "自动打卡后 today=true");
  const r2 = await srs.ensureUnitCards("U999", [9001]);
  ok(r2.existed === true && r2.checkedIn === false, "重复完成不重复打卡");
}

console.log(`\n${pass} 通过, ${fail} 失败`);
process.exit(fail ? 1 : 0);
