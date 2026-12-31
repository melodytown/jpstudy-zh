import { preferences } from "./storage/preferences.js";
// 设置（路由视图）：朗读语速/音色、进度备份、数据概况

import { el, toast } from "./core/dom.js";
import { speak, japaneseVoice, jaVoices, voicesReady, voicesGaveUp, onVoicesReady, TTS_HINT } from "./services/tts.js";
import { cardSummary } from "./domain/review/cards.js";
import { completedUnits } from "./domain/progress.js";
import { clearProgress } from "./storage/snapshot.js";
import { backupButtons, reloadAfterSave } from "./components/progress-backup.js";

/** @param {HTMLElement} view @param {import("./core/router.js").ViewContext} [context] */
export async function render(view, { signal, summary } = {}) {
  const [{ stats: st }, done] = await Promise.all([summary ?? cardSummary(), completedUnits(summary)]);

  if (signal?.aborted) return;
  view.append(
    el("div", { class: "kicker" }, "せってい · 设置"),
    el("h1", { class: "page" }, "设置"),
  );

  // —— 配色（青叶手账默认 + 6 套经典暖色主题，日/夜随系统） ——
  /** @type {Array<[string, string, string[]]>} */
  const THEMES = [
    ["aoba-desk", "青叶手账", ["#F2F2F2", "#58CC02", "#151B31"]],
    ["warm-paper", "暖纸", ["#FAF4EA", "#B75A33", "#2E2318"]],
    ["rice-tea", "米茶", ["#F5F0E3", "#8C6D3F", "#2F2920"]],
    ["chestnut", "栗棕", ["#F3EBE0", "#7A4B2C", "#2B211A"]],
    ["ume", "绯梅", ["#FAF0EC", "#B05060", "#2E2024"]],
    ["matcha", "抹茶", ["#F4F2E5", "#6B7F4B", "#26291C"]],
    ["ajisai", "紫阳", ["#F5F0F3", "#7A5C8E", "#28212B"]],
  ];
  const currentTheme = preferences.theme();
  const themeRow = el("div", { class: "theme-row" });
  for (const [key, name, dots] of THEMES) {
    const chip = el("button", {
      class: `theme-chip${key === currentTheme ? " active" : ""}`,
      onclick: () => {
        document.documentElement.dataset.theme = key;
        preferences.setTheme(key);
        for (const c of themeRow.children) c.classList.remove("active");
        chip.classList.add("active");
      },
    },
      el("span", { class: "dots" }, dots.map((c) => el("i", { style: `background:${c}` }))),
      name);
    themeRow.append(chip);
  }
  view.append(el("div", { class: "card set-group" },
    el("h3", {}, "配色"),
    el("div", { class: "d" }, "默认采用「青叶手账」手账桌风格，另保留六套经典暖色护眼配色，日间/夜间随系统自动切换，选择会记住。"),
    themeRow,
  ));

  // —— 朗读 ——
  const rate = preferences.speechRate();
  const rateLabel = el("span", { class: "dim small" }, `${rate.toFixed(2)}x`);
  const voiceSel = el("select", {
    onchange: (e) => { preferences.setSpeechVoice(e.target.value); toast("音色已保存"); },
  });
  const voiceLine = el("div", { class: "d" }, "");
  const refreshVoices = () => {
    const voice = japaneseVoice();
    voiceLine.textContent = voice ? `当前音色：${voice.name}` : ((voicesReady() || voicesGaveUp()) ? TTS_HINT : "正在检测系统语音…");
    voiceSel.textContent = "";
    for (const v of jaVoices()) {
      voiceSel.append(el("option", { value: v.name, selected: voice?.name === v.name ? "" : undefined }, v.name));
    }
  };
  refreshVoices();
  const unsubscribe = onVoicesReady(refreshVoices); // 语音表在 Safari/iOS 上异步加载，就绪后补一次
  view.append(el("div", { class: "card set-group" },
    el("h3", {}, "朗读"),
    voiceLine,
    el("label", { class: "inline" }, "语速 ",
      el("input", {
        type: "range", min: "0.5", max: "1.3", step: "0.05", value: String(rate),
        oninput: (e) => {
          const v = Number(e.target.value);
          preferences.setSpeechRate(v);
          rateLabel.textContent = `${v.toFixed(2)}x`;
        },
      }), rateLabel),
    el("label", { class: "inline" }, "音色 ", voiceSel),
    el("div", { class: "row", style: "margin-top:12px" },
      el("button", { onclick: () => speak("こんにちは、日本語を勉強しましょう。") }, "试听")),
  ));

  // —— 数据 ——
  view.append(el("div", { class: "card set-group" },
    el("h3", {}, "学习数据"),
    el("div", { class: "d" },
      `卡片 ${st.total} 张（待复习 ${st.due} / 未学 ${st.fresh}）· 已完成 ${done.size} 课 · 今天复习 ${st.reviewedToday} 张`),
    el("div", { class: "row" },
      backupButtons(signal),
    ),
    el("div", { class: "dim small", style: "margin-top:10px" },
      "进度只存在这台电脑的浏览器里；换机器或重装前请先导出。"),
  ));

  // —— 危险区 ——
  view.append(el("div", { class: "card set-group" },
    el("h3", {}, "重置"),
    el("div", { class: "d" }, "清空全部学习进度（卡片、完成记录、复习日志）——不可恢复。"),
    el("button", {
      class: "ghost", style: "color:var(--bad);border-color:var(--bad)",
      onclick: async () => {
        if (!confirm("确定清空全部学习进度？此操作不可恢复。")) return;
        await clearProgress();
        if (signal?.aborted) return;
        toast("已清空");
        reloadAfterSave(signal, 600);
      },
    }, "清空学习进度"),
  ));
  return unsubscribe;
}
