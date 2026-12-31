// npm run build:pages 后运行。可传入另一份静态站点目录和轮数，复测同一组冷启动。
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, resolve, sep } from "node:path";
import { gzipSync } from "node:zlib";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || "playwright");
const root = resolve(process.argv[2] || "dist");
const rounds = Number(process.argv[3] ?? 3);
const prefix = "/jpstudy-zh/";
const requests = [];
const types = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".png": "image/png" };
const server = createServer((req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  const file = resolve(root, path.slice(prefix.length) || "index.html");
  if (!path.startsWith(prefix) || !file.startsWith(root + sep)) return res.writeHead(404).end();
  requests.push(req.url);
  try {
    const body = gzipSync(readFileSync(file));
    res.writeHead(200, {
      "Content-Type": types[extname(file)] ?? "application/json",
      "Content-Encoding": "gzip", "Cache-Control": "public,max-age=600",
    }).end(body);
  } catch { res.writeHead(404).end(); }
});
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const baseURL = "http://127.0.0.1:" + server.address().port + prefix;
const mobile = { baseURL, isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } };

async function measure(route, selector) {
  const context = await browser.newContext(mobile);
  try {
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.setBlockedURLs", { urls: ["https://*"] });
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 90000,
    });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.addInitScript(sel => {
      const watch = new MutationObserver(() => {
        if (!document.querySelector(sel)) return;
        watch.disconnect();
        requestAnimationFrame(() => { window.readyMs = Math.round(performance.now()); });
      });
      watch.observe(document, { subtree: true, childList: true });
    }, selector);
    await page.goto(baseURL + "#/" + route, { waitUntil: "commit" });
    await page.waitForFunction(() => window.readyMs);
    return await page.evaluate(() => {
      const entries = performance.getEntriesByType("resource")
        .filter(r => r.responseEnd <= window.readyMs && r.name.startsWith(location.origin));
      return { ms: window.readyMs, requests: entries.length, bytes: entries.reduce((n, r) => n + r.encodedBodySize, 0) };
    });
  } finally { await context.close(); }
}

async function checkPages() {
  const context = await browser.newContext(mobile);
  const page = await context.newPage();
  // 暂停外部字体，确认正文不依赖其响应。路由拦截也会禁用普通 HTTP 缓存。
  await page.route("https://**/*", () => {});
  await page.goto(baseURL + "#/unit/u002", { waitUntil: "commit" });
  await page.locator(".foot-nav").waitFor({ timeout: 5000 });
  assert.equal(requests.some(path => path.includes("/data/index.json")), false);
  assert.equal(requests.filter(path => path.includes("/data/catalog.json")).length, 1);
  await page.unrouteAll();
  await page.route("https://**/*", r => r.abort());
  await page.evaluate(async () => {
    const s = await import("./assets/srs.js");
    const { words } = await (await fetch("data/units/u002.json")).json();
    await s.ensureUnitCards("u040", words.map(w => w.id));
    for (const row of await s.allCards()) await s.rate(row, s.Rating.Good);
    await navigator.serviceWorker.register("sw.js");
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  requests.length = 0;
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByText("确认学完本课", { exact: true }).waitFor();
  await page.goto(baseURL + "#/");
  await page.locator(".wort-card .wbig").waitFor();
  assert.match(await page.locator(".start-card").innerText(), /已学 2\/\d+ 课/);
  assert.deepEqual(requests.filter(path => /\/assets\/build\/|\/data\/[^/]+\.json/.test(path)), []);
  await context.setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator(".wort-card .wbig").waitFor();
  await page.goto(baseURL + "#/unit/u002");
  await page.getByText("确认学完本课", { exact: true }).waitFor();
  await page.goto(baseURL + "#/grammar/wa");
  await page.locator(".acc.open .acc-body").waitFor();
  await context.close();
  console.log("通过字体阻塞、推定完成、缓存命中、离线重开和语法深链检查");
}

try {
  if (!process.argv[2]) await checkPages();
  for (const [route, selector] of [["", ".start-card"], ["unit/u002", ".foot-nav"], ["unit/u130", ".foot-nav"]]) {
    const runs = [];
    for (let i = 0; i < rounds; i++) runs.push(await measure(route, selector));
    console.log(route || "首页", runs);
  }
} finally {
  await browser.close();
  server.close();
}
