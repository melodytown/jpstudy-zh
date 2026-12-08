// 公共工具：DOM、数据加载、注音渲染、音频、IndexedDB
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function el(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") node.className = v;
    else if (k === "html") node.innerHTML = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else if (v !== undefined && v !== null) node.setAttribute(k, v);
  }
  for (const kid of kids.flat()) {
    if (kid == null) continue;
    node.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return node;
}

const cache = new Map();
export async function getJSON(url) {
  if (cache.has(url)) return cache.get(url);
  const p = fetch(url).then((r) => {
    if (!r.ok) throw new Error(`${url} ${r.status}`);
    return r.json();
  });
  cache.set(url, p);
  return p;
}

/** ruby: [[base, reading|null], ...] → DocumentFragment */
export function rubyFrag(ruby) {
  const frag = document.createDocumentFragment();
  for (const pair of ruby ?? []) {
    const [base, reading] = pair;
    if (!base) continue;
    if (reading) {
      const rt = el("rt", {}, reading);
      frag.append(el("ruby", {}, base, rt));
    } else {
      frag.append(document.createTextNode(base));
    }
  }
  return frag;
}

export function rubySpan(ruby, cls = "ja") {
  const span = el("span", { class: cls });
  span.append(rubyFrag(ruby));
  return span;
}

// OpenJLPT 的注音格式：{漢字|かんじ} → ruby HTML
export function furiganaToRuby(s) {
  const esc = (x) => x.replace(/&/g, "\u0026amp;").replace(/</g, "\u0026lt;");
  return esc(s).replace(/\{([^|{}]+)\|([^}]+)\}/g, "<ruby>$1<rt>$2</rt></ruby>");
}

let audioEl = null;
export function playAudio(file) {
  if (!file) return;
  if (!audioEl) audioEl = new Audio();
  audioEl.src = `media/${file}`;
  audioEl.currentTime = 0;
  audioEl.play().catch(() => {});
}

export function audioBtn(file) {
  if (!file) return el("span");
  return el("button", { class: "play", title: "播放", onclick: () => playAudio(file) }, "🔊");
}

// ---------- IndexedDB ----------
const DB_NAME = "jpstudy";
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

export async function idbAll(store) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const req = d.transaction(store, "readonly").objectStore(store).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function idbPut(store, value) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const req = d.transaction(store, "readwrite").objectStore(store).put(value);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function idbGet(store, key) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const req = d.transaction(store, "readonly").objectStore(store).get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function idbBulkPut(store, values) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction(store, "readwrite");
    for (const v of values) tx.objectStore(store).put(v);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

export async function idbClear(store) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const req = d.transaction(store, "readwrite").objectStore(store).clear();
    req.onsuccess = () => resolve(true);
    req.onerror = () => reject(req.error);
  });
}

export const qs = (k) => new URLSearchParams(location.search).get(k);
export const today = () => new Date().toISOString().slice(0, 10);

export function toast(msg) {
  const t = el("div", { class: "card small", style: "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:99" }, msg);
  document.body.append(t);
  setTimeout(() => t.remove(), 1600);
}

// ---------- 运行时信息（只有桌面版提供 /__jpstudy） ----------
// 静态服务器（python -m http.server）下取不到，返回 null，页面当作普通站点用。
export async function runtimeInfo() {
  try {
    const r = await fetch("__jpstudy", { cache: "no-store" });
    if (!r.ok) return null;
    const info = await r.json();
    return info?.app === "jpstudy" ? info : null;
  } catch {
    return null;
  }
}

// 跑在备用端口时提醒一句：进度按端口隔离，换个端口就等于换了一套进度。
async function mountRuntimeNotice() {
  const info = await runtimeInfo();
  if (!info || info.primary) return;
  const bar = el("div", { class: "notice" },
    el("strong", {}, `备用端口 ${info.port}　`),
    "默认端口 17321 被别的程序占用，本次改用这个端口。学习进度按端口隔离：这里看到的进度与默认端口互不相通，要迁移请用首页的「导出进度 / 导入进度」。",
  );
  // SPA 外壳没有 header.top，提醒条置顶全宽（路由切换不会清掉它）
  document.body.prepend(bar);
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountRuntimeNotice);
  else mountRuntimeNotice();
}

// ---------- 系统语音（TTS） ----------
// 例句音频（VoicePeak 合成）只覆盖 687 / 12951 句，其余句子和五十音都靠系统日语语音。
// 系统没装 ja-JP 语音时 speechSynthesis 会静默不发声，所以必须明确告诉用户怎么装，
// 不能让按钮点了像坏的一样。
// iOS/Safari 注意：语音表异步加载，空表 ≠ 没装日语语音（见 voicesReady）；
// 首次 speak() 必须同步发生在用户手势内，否则被 WebKit 静默丢弃（见文末 unlock）。

export function jaVoices() {
  if (typeof speechSynthesis === "undefined") return [];
  return (speechSynthesis.getVoices() || []).filter((v) => /^ja([-_]|$)/i.test(v.lang));
}

// 语音表是否已加载：Safari/iOS 刚打开页面时 getVoices() 返回空数组，
// 不能据此判定「没装日语语音」。
export function voicesReady() {
  return typeof speechSynthesis !== "undefined" && (speechSynthesis.getVoices() || []).length > 0;
}

// 等待超时也没拿到语音表（无语音环境/冷启动太慢）：此后按「未装」处理，照常弹提示，不静默。
let voicesGaveUpFlag = false;
export function voicesGaveUp() {
  return voicesGaveUpFlag;
}

// 语音表就绪通知。Safari/iOS 的语音表异步加载：空表 ≠ 未装；超时才按「拿不到」出结论，
// 但晚到的语音表会推翻「未装」并再次通知（已渲染的页面自动纠正）。
// 订阅是单槽位：页面每次渲染重新登记、覆盖旧回调（旧视图已 detached），不随浏览泄漏；
// 全站只挂一个 voiceschanged 监听器和一条轮询，返回退订函数供路由清理。
let voiceListener = null;
let voiceWatch = null;
let voiceListening = false;

function fireVoiceListener() {
  if (voiceListener) voiceListener();
}

function settleVoices() {
  if (!voicesReady()) return; // 空表事件不收工：继续轮询到就绪或超时，免得 gaveUp 永远置不上
  if (voiceWatch) { clearInterval(voiceWatch); voiceWatch = null; }
  voicesGaveUpFlag = false; // 晚到的语音表推翻「未装」结论
  fireVoiceListener();
}

export function onVoicesReady(cb) {
  voiceListener = cb;
  const off = () => { if (voiceListener === cb) voiceListener = null; };
  if (typeof speechSynthesis === "undefined") { voicesGaveUpFlag = true; cb(); return off; }
  if (voicesReady()) { cb(); return off; }
  if (!voiceListening) {
    voiceListening = true;
    try {
      speechSynthesis.addEventListener("voiceschanged", settleVoices);
    } catch (e) { /* 老实现没有 addEventListener，轮询兑底 */ }
  }
  if (!voiceWatch) {
    let tries = 20; // 最多等 ~6 秒
    voiceWatch = setInterval(() => {
      if (voicesReady()) settleVoices();
      else if (--tries <= 0) {
        if (voiceWatch) { clearInterval(voiceWatch); voiceWatch = null; }
        voicesGaveUpFlag = true;
        fireVoiceListener(); // 按「未装」出结论；晚到货时 voiceschanged 会翻案再通知
      }
    }, 300);
  }
  return off;
}

// 自行布防：即使用户从不打开五十音/设置页，超时后 voicesGaveUp() 也会成立，
// speak() 在无语音环境照常弹 TTS_HINT，而不是永远 lang 兑底静默不出声。
onVoicesReady(() => {});

export function japaneseVoice() {
  const ja = jaVoices();
  const prefer = localStorage.getItem("ttsVoice"); // 设置页选定的音色
  return ja.find((v) => v.name === prefer) ?? ja[0] ?? null;
}

export const TTS_HINT = (() => {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  const touchMac = typeof navigator !== "undefined" && navigator.maxTouchPoints > 1; // iPadOS 伪装 Mac UA
  if (/iPhone|iPad|iPod/.test(ua) || (/Mac/.test(ua) && touchMac)) return "系统里没有日语语音：设置 → 辅助功能 → 朗读内容 → 声音 → 日语，下载一个音色";
  if (/Mac/.test(ua)) return "系统里没有日语语音：系统设置 → 辅助功能 → 朗读内容 → 系统声音 → 管理声音 → 日语";
  return "系统里没有日语语音：设置 → 时间和语言 → 语言 → 添加「日本語」并勾选「语音」";
})();

export function speak(text, { rate } = {}) {
  if (!text) return false;
  if (typeof speechSynthesis === "undefined") {
    toast("这个浏览器不支持语音合成");
    return false;
  }
  const voice = japaneseVoice();
  if (!voice && (voicesReady() || voicesGaveUp())) {
    toast(TTS_HINT); // 语音表已就绪（或确认拿不到）却确实没有日语语音，才提示安装；未就绪时 lang 兑底照播
    return false;
  }
  const r = rate ?? (Number(localStorage.getItem("ttsRate")) || 0.9); // 设置页可调
  const u = new SpeechSynthesisUtterance(text);
  u.lang = voice ? voice.lang : "ja-JP"; // 语音表未加载完：先用 lang 兑底，不误伤 iOS 的手势时机
  if (voice) u.voice = voice;
  u.rate = r;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
  return true;
}

// iOS 首次 speak() 必须同步发生在用户手势内，否则被静默丢弃。
// 练习页「进入即自动播」是 setTimeout 触发的，可能成为首次——所以在用户第一次触摸时
// 先用一句不可见的空白 utterance 解锁，让后续编程触发的朗读也能出声（其他平台无副作用）。
if (typeof document !== "undefined" && typeof speechSynthesis !== "undefined") {
  const unlock = () => {
    document.removeEventListener("pointerdown", unlock);
    document.removeEventListener("keydown", unlock);
    try {
      const u = new SpeechSynthesisUtterance(" ");
      u.volume = 0;
      speechSynthesis.speak(u);
    } catch (e) { /* 解锁失败不影响后续点击朗读 */ }
  };
  document.addEventListener("pointerdown", unlock, { passive: true });
  document.addEventListener("keydown", unlock);
}