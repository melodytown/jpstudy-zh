// 五十音表（路由视图）：行 × 段标准表格，平/片假名同格对照（方案 B）
// 行 = 辅音（あ行〜わ行）、段 = 元音（あ段〜お段），格内 平(大)・片(小)・罗马字，点格朗读

import { el } from "./core/dom.js";
import { getJSON } from "./core/resources.js";
import { ensureTtsAudio, hasAudioForText, playText } from "./services/audio.js";
import { japaneseVoice, voicesReady, voicesGaveUp, onVoicesReady, TTS_HINT } from "./services/tts.js";
const GYO_ORDER = {
  清音: ["あ", "か", "さ", "た", "な", "は", "ま", "や", "ら", "わ", "ん"],
  濁音: ["が", "ざ", "だ", "ば"],
  半濁音: ["ぱ"],
  拗音: ["き", "し", "ち", "に", "ひ", "み", "り", "ぎ", "じ", "び", "ぴ"],
};
const DAN_ORDER = ["あ", "い", "う", "え", "お"];
const SMALL_ORDER = ["ゃ", "ゅ", "ょ"];

/**
 * 行 × 段表格：行名在左、段名在上；格 = 平(大)+片(小)+罗马字，点格朗读。
 * opts.highlightGyo：高亮的行名集合（u000 课分天进度用）。
 */
export function kanaGrid(kana, { highlightGyo = null } = {}) {
  const map = new Map(kana.map((k) => [`${k.group}|${k.gyo}|${k.dan}`, k]));

  const cell = (k) => {
    if (!k) return el("td", { class: "kvoid" }, "／");
    return el("td", {
      class: `kcell${highlightGyo && !highlightGyo.has(k.gyo) ? " dim" : ""}`,
      onclick: () => playText(k.hira, { audio: k.audio }),
    },
      el("div", { class: "pair" },
        el("span", { class: "hira jp" }, k.hira),
        el("span", { class: "kata jp" }, k.kata)),
      el("div", { class: "kroma" }, k.roma),
    );
  };

  const table = (group, dans, colLabel) => {
    const gyos = GYO_ORDER[group].filter((g) => kana.some((k) => k.group === group && k.gyo === g));
    const t = el("table", { class: "ktable" });
    t.append(el("tr", {},
      el("th", { class: "corner" }, ""),
      ...dans.map((d) => el("th", { class: "dan" }, colLabel(d)))));
    for (const gyo of gyos) {
      t.append(el("tr", {},
        el("th", { class: "gyo" }, `${gyo}行`),
        ...dans.map((d) => cell(map.get(`${group}|${gyo}|${d}`)))));
    }
    return t;
  };

  const wrap = el("div", { class: "ktable-wrap" });
  for (const group of ["清音", "濁音", "半濁音"]) {
    const items = kana.filter((k) => k.group === group && k.gyo !== "ん");
    if (!items.length) continue;
    wrap.append(el("h2", { class: "ktable-title" }, group,
      el("span", { class: "dim small" }, `　${items.length + (group === "清音" ? 1 : 0)} 个`)));
    wrap.append(table(group, DAN_ORDER, (d) => `${d}段`));
    if (group === "清音") {
      // 拨音无段坐标，按传统排在表下，可点击朗读
      const nKana = kana.find((k) => k.hira === "ん");
      wrap.append(el("div", { class: "ktable-note" }, "拨音：",
        el("button", {
          class: "kcell-inline",
          type: "button",
          title: "点击朗读拨音 ん（n）",
          onclick: () => playText("ん", { audio: nKana?.audio }),
        }, el("span", { class: "jp" }, "ん / ン"), "（n） ▶")));
    }
  }
  const youon = kana.filter((k) => k.group === "拗音");
  if (youon.length) {
    wrap.append(el("h2", { class: "ktable-title" }, "拗音",
      el("span", { class: "dim small" }, `　${youon.length} 个 · 小写ゃゅょ`)));
    wrap.append(table("拗音", SMALL_ORDER, (d) => d));
  }
  return wrap;
}

/** @param {HTMLElement} view @param {import("./core/router.js").ViewContext} [context] */
export async function render(view, { signal } = {}) {
  const [kana] = await Promise.all([getJSON("data/kana.json"), ensureTtsAudio()]);

  if (signal?.aborted) return;
  view.textContent = "";
  view.append(
    el("h1", { class: "page" }, "五十音"),
    el("div", { class: "dim", style: "margin-bottom:14px" },
      "行 = 辅音（あ行〜わ行）、段 = 元音（あ段〜お段）：如「か」在 か行 × あ段 = k + a = ka。点格朗读。"),
    kanaGrid(kana),
  );

  const builtInCount = kana.filter((k) => k.audio || hasAudioForText(k.hira)).length;
  if (builtInCount === kana.length && kana.length > 0) {
    view.append(el("div", { class: "dim small", style: "margin-top:10px" },
      `点格可朗读（已内置 Kokoro 日语自然人声音频 · ${builtInCount} 音全覆盖）`));
    return;
  }

  const voiceInfo = el("div", { class: "dim small", style: "margin-top:10px" });
  const voiceCard = el("div", { class: "card small", style: "margin-top:10px" });
  const refreshVoiceInfo = () => {
    const voice = japaneseVoice();
    const known = voicesReady() || voicesGaveUp(); // 已就绪或确认拿不到 → 才能下结论
    voiceInfo.textContent = voice
      ? `点格可朗读（系统语音：${voice.name}）`
      : known ? "点格可朗读，但需要先安装日语语音" : "点格可朗读（正在检测系统语音…）";
    voiceCard.textContent = "";
    if (!voice && known) {
      voiceCard.append(
        el("div", {}, "当前系统没有日语语音，点了不会出声。"),
        el("div", { class: "dim", style: "margin-top:4px" }, TTS_HINT));
    }
    voiceCard.hidden = voiceCard.children.length === 0; // 有语音时不挂空卡片
  };
  refreshVoiceInfo();
  const unsubscribe = onVoicesReady(refreshVoiceInfo); // 语音表在 Safari/iOS 上异步加载，就绪后补一次
  view.append(voiceInfo, voiceCard);
  return unsubscribe;
}
