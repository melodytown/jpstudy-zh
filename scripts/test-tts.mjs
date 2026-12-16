// TTS 契约回归（对应 site/SPEC.md「两种发声要分清」的三分支状态机）：
//   1) 语音表同步可用 + 有 ja 语音 → speak() 用「设置页选中/首个」ja 语音朗读，返回 true
//   2) 语音表已加载但无 ja 语音 → speak() 返回 false 并弹 TTS_HINT（不静默失败）
//   3) 语音表异步（Safari/Chromium voiceschanged）→ 未就绪时 lang=ja-JP 兜底返回 true，就绪后自动切语音
//   4) 语音表永远为空（无语音环境）→ 超时后 voicesGaveUp() 成立，speak() 返回 false 并弹提示
// 无需浏览器：用最小 DOM / speechSynthesis 桩在 Node 里跑 services/tts.js 的状态机。
// 跑法：npm run test:tts

const BASE = new URL("../site/assets/services/tts.js", import.meta.url).href;

let toasts = [];
let store = new Map();
let docListeners = new Map();

function stubEnv(ss) {
  toasts = [];
  store = new Map();
  docListeners = new Map();
  globalThis.speechSynthesis = ss;
  globalThis.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  const node = () => ({
    kids: [], style: {}, className: "", hidden: false, textContent: "",
    setAttribute() {}, addEventListener() {}, remove() {},
    append(...a) { this.kids.push(...a); },
  });
  globalThis.document = {
    readyState: "complete",
    createElement: node,
    createTextNode: (s) => ({ text: String(s) }),
    body: { append: (n) => toasts.push(n), prepend() {} },
    addEventListener: (ev, fn) => docListeners.set(ev, fn),
    removeEventListener: (ev) => docListeners.delete(ev),
  };
}

function makeSS({ voices, fireEmptyEvent = false } = {}) {
  const listeners = [];
  const spoken = [];
  return {
    listeners, spoken,
    getVoices: () => voices.list,
    addEventListener: (ev, fn) => {
      listeners.push(fn);
      if (fireEmptyEvent) setTimeout(fn, 50); // 提前发一次空表 voiceschanged（WebKit 坑）
    },
    removeEventListener: (ev, fn) => {
      const i = listeners.indexOf(fn);
      if (i >= 0) listeners.splice(i, 1);
    },
    cancel: () => {},
    speak: (u) => spoken.push(u),
  };
}

const toastText = () => toasts.map((n) => (n.kids || []).map((k) => k.text ?? "").join("")).join(" | ");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let failed = 0;
function check(name, cond, detail = "") {
  console.log(`${cond ? "ok  " : "FAIL"} ${name}${cond ? "" : "  ← " + detail}`);
  if (!cond) failed++;
}

// —— 1) 同步可用 + 有 ja 语音：按设置页音色朗读 ——
{
  const voices = { list: [{ name: "Kyoko", lang: "ja-JP" }, { name: "Ayumi", lang: "ja-JP" }] };
  const ss = makeSS({ voices });
  stubEnv(ss);
  store.set("ttsVoice", "Ayumi");
  const m = await import(`${BASE}?case=1`);
  m.initSpeech();
  const ret = m.speak("こんにちは");
  const u = ss.spoken.filter((x) => x.text === "こんにちは").pop();
  check("1. 有 ja 语音 → 返回 true", ret === true);
  check("1. 用设置页选中的音色 Ayumi", u?.voice?.name === "Ayumi", JSON.stringify(u?.voice));
  check("1. 不弹提示", toastText() === "", toastText());
  check("1. voicesReady() 为真", m.voicesReady() === true);

  // 首触解锁：pointerdown 后有一次 volume=0 的静默 utterance（iOS 手势门槛）
  const before = ss.spoken.length;
  docListeners.get("pointerdown")?.();
  const silent = ss.spoken.slice(before);
  check("1. 首次触摸触发静默解锁 utterance", silent.length === 1 && silent[0].volume === 0, JSON.stringify(silent));
}

// —— 2) 已加载但无 ja 语音：返回 false 并弹 TTS_HINT ——
{
  const voices = { list: [{ name: "Zira", lang: "en-US" }] };
  const ss = makeSS({ voices });
  stubEnv(ss);
  const m = await import(`${BASE}?case=2`);
  m.initSpeech();
  const ret = m.speak("こんにちは");
  check("2. 无 ja 语音 → 返回 false", ret === false);
  check("2. 弹 TTS_HINT（不静默失败）", toastText().includes("系统里没有日语语音"), toastText());
}

// —— 3) 语音表异步：未就绪 lang 兜底，就绪后自动切语音 ——
{
  const voices = { list: [] };
  const ss = makeSS({ voices, fireEmptyEvent: true });
  stubEnv(ss);
  const m = await import(`${BASE}?case=3`);
  m.initSpeech();
  const ret1 = m.speak("おはよう");
  const u1 = ss.spoken.filter((x) => x.text === "おはよう").pop();
  check("3. 未就绪 → lang=ja-JP 兜底返回 true", ret1 === true && u1?.voice == null && u1?.lang === "ja-JP", JSON.stringify(u1));
  check("3. 未就绪不误报「未装」", toastText() === "", toastText());

  voices.list = [{ name: "Kyoko", lang: "ja-JP" }]; // 晚到货
  ss.listeners.slice().forEach((fn) => fn());       // voiceschanged
  check("3. 就绪后 voicesReady() 为真", m.voicesReady() === true);
  const ret2 = m.speak("こんばんは");
  const u2 = ss.spoken.filter((x) => x.text === "こんばんは").pop();
  check("3. 就绪后自动用上 ja 语音", ret2 === true && u2?.voice?.name === "Kyoko", JSON.stringify(u2?.voice));
}

// —— 4) 语音表永远为空：超时后按「未装」出结论，不静默 ——
{
  const voices = { list: [] };
  const ss = makeSS({ voices, fireEmptyEvent: true });
  stubEnv(ss);
  const m = await import(`${BASE}?case=4`);
  m.initSpeech();
  await sleep(6500); // 等轮询超时（~6s）
  check("4. 超时后 voicesGaveUp() 为真", m.voicesGaveUp() === true);
  const ret = m.speak("ねこ");
  check("4. speak() 返回 false", ret === false);
  check("4. 弹 TTS_HINT（不静默失败）", toastText().includes("系统里没有日语语音"), toastText());
}

console.log(failed ? `\n${failed} 项失败` : "\n全部通过");
process.exit(failed ? 1 : 0);
