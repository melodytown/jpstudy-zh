// 仅优化 GitHub Pages 发布物。site/ 仍可直接预览、打包桌面版。
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { cpSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { sceneFor } from "../site/assets/domain/scenes.js";
import assert from "node:assert/strict";

const hash = value => createHash("sha256").update(value).digest("hex").slice(0, 16);
const read = file => readFileSync("site/" + file, "utf8");
cpSync("site", "dist", { recursive: true });
const { metafile: { outputs } } = await build({
  entryPoints: ["site/assets/app.js", "site/assets/app.css"],
  outdir: "dist/assets/build", entryNames: "[name]-[hash]", bundle: true, minify: true,
  format: "esm", splitting: true, charset: "utf8", metafile: true,
  target: ["es2022", "safari16"],
});
const relative = file => file.slice("dist/".length);
const files = Object.keys(outputs);
function entry(name) {
  const path = files.find(file => outputs[file].entryPoint === "site/assets/" + name);
  if (!path) throw Error("缺少入口 " + name);
  return path;
}

// 只预加载当前路由的静态依赖，不递归进入其他动态入口。
function dependencies(name) {
  const paths = new Set([entry(name)]);
  for (const file of paths) {
    for (const dep of outputs[file].imports) {
      if (dep.kind === "import-statement") paths.add(dep.path);
    }
  }
  return [...paths].map(relative);
}
const shell = dependencies("app.js");
const routes = {}, scenes = {};
for (const { entryPoint } of Object.values(outputs)) {
  if (!entryPoint?.endsWith(".js")) continue;
  const name = entryPoint.slice("site/assets/".length);
  const key = basename(name, ".js");
  if (!name.includes("/") && key !== "app") {
    routes[key] = dependencies(name).filter(path => !shell.includes(path));
  } else if (name.startsWith("components/")) {
    scenes[key.replace(/-lesson$/, "")] = dependencies(name).filter(path => !shell.includes(path));
  }
}
const data = {};
for (const name of readdirSync("site/data").filter(name => name.endsWith(".json"))) {
  const file = "data/" + name;
  let body = read(file);
  if (name === "words-lite.json" || name === "tts-audio.json" || name === "phrases.json") {
    // 把长度差异大的中文释义放在行尾，便于压缩相邻的词形、读音和音频名。
    // 仅优化发布副本，词条顺序、字段和值都必须保留。
    const original = JSON.parse(body);
    body = JSON.stringify(name === "words-lite.json"
      ? original.map(({ z, ...word }) => ({ ...word, z }))
      : original);
    assert.deepEqual(JSON.parse(body), original);
    writeFileSync("dist/" + file, body);
  }
  data[file] = file + "?v=" + hash(body);
}
// 把课号和计数字段集中在每行开头，保持目录的压缩体积。
const catalog = JSON.parse(read("data/index.json")).map(({ wordIds, id, n, wc, sc, ...unit }) => {
  const { words = [] } = JSON.parse(read(`data/units/${id}.json`));
  assert.deepEqual(words.map(w => w.id), wordIds, id + " 的新词与索引不一致");
  return { id, n, wc, sc, ...unit };
});
const compact = JSON.stringify(catalog);
writeFileSync("dist/data/catalog.json", compact);
data["data/catalog.json"] = "data/catalog.json?v=" + hash(compact);

// 在浏览器发现 CSS 和执行模块前发出请求。preload 失败时仍由原路由负责加载和报错。
function preload(shell, routes, scenes, data, sceneFor) {
  globalThis.jpstudyDataUrls = data;
  const [, route = "", id] = location.hash.split("/");
  const kind = route === "unit" && /^u\d+$/.test(id) ? sceneFor(id) : null;
  const page = route || "home";
  const routeFiles = Object.hasOwn(routes, page) ? routes[page] : [];
  const modules = new Set([...shell, ...routeFiles, ...(scenes[kind] ?? [])]);
  for (const href of modules) {
    const link = document.createElement("link");
    link.rel = "modulepreload";
    link.href = href;
    document.head.append(link);
  }
  function json(file) {
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "fetch";
    link.crossOrigin = "anonymous";
    link.href = data[file] || file;
    document.head.append(link);
  }
  if (["", "unit", "units", "challenge", "reading", "settings", "search"].includes(route)) json("data/catalog.json");
  if (["", "unit", "units", "challenge"].includes(route)) json("data/curriculum-stages.json");
  if (route === "unit" && /^u\d+$/.test(id)) json("data/units/" + id + ".json");
  if (route === "unit" && id === "u000") json("data/kana.json");
  json("data/tts-audio.json");
}
const args = [shell, routes, scenes, data].map(value => JSON.stringify(value)).join(",");
const html = read("index.html")
  .replace('<link rel="modulepreload" href="assets/app.js">', () =>
    `<script>(${preload})(${args},${sceneFor})</script>`)
  .replace('src="assets/app.js"', `src="${relative(entry("app.js"))}"`)
  .replace('href="assets/app.css"', `href="${relative(entry("app.css"))}"`);
assert.ok(html.includes("jpstudyDataUrls") && html.includes(relative(entry("app.css")))
  && html.includes(`src="${relative(entry("app.js"))}"`), "发布入口未替换");
writeFileSync("dist/index.html", html);

// 源码仍供旧页面使用。新版离线安装只缓存打包后的模块，避免双份下载。
const release = { version: "-" + hash(html), assets: files.map(relative), data: Object.values(data) };
const sw = read("sw.js").replace("const RELEASE = null;", `const RELEASE = ${JSON.stringify(release)};`);
assert.ok(sw.includes(release.version), "离线清单未替换");
writeFileSync("dist/sw.js", sw);
console.log(`Pages → dist/，共 ${files.length} 个脚本和样式文件`);
