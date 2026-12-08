// 设置（路由视图）：朗读语速/音色、进度备份、数据概况
import { el, speak, japaneseVoice, jaVoices, voicesReady, voicesGaveUp, onVoicesReady, TTS_HINT, toast } from "./lib.js";
import { stats, completedUnits, exportProgress, importProgress, clearProgress } from "./srs.js";

export async function render(view) {
  const [st, done] = await Promise.all([stats(), completedUnits()]);

  view.append(
    el("div", { class: "kicker" }, "せってい · 设置"),
    el("h1", { class: "page" }, "设置"),
  );

  // —— 配色（6 套暖色主题，日/夜随系统） ——
  const THEMES = [
    ["warm-paper", "暖纸", ["#FAF4EA", "#B75A33", "#2E2318"]],
    ["rice-tea", "米茶", ["#F5F0E3", "#8C6D3F", "#2F2920"]],
    ["chestnut", "栗棕", ["#F3EBE0", "#7A4B2C", "#2B211A"]],
    ["ume", "绯梅", ["#FAF0EC", "#B05060", "#2E2024"]],
    ["matcha", "抹茶", ["#F4F2E5", "#6B7F4B", "#26291C"]],
    ["ajisai", "紫阳", ["#F5F0F3", "#7A5C8E", "#28212B"]],
  ];
  const currentTheme = localStorage.getItem("theme") ?? "warm-paper";
  const themeRow = el("div", { class: "theme-row" });
  for (const [key, name, dots] of THEMES) {
    const chip = el("button", {
      class: `theme-chip${key === currentTheme ? " active" : ""}`,
      onclick: () => {
        document.documentElement.dataset.theme = key;
        localStorage.setItem("theme", key);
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
    el("div", { class: "d" }, "六套暖色护眼主题（1 暖纸 / 3 米茶 / 4 栗棕 / 7 绯梅 / 8 抹茶 / 10 紫阳），日间/夜间随系统自动切换，选择会记住。"),
    themeRow,
  ));

  // —— 朗读 ——
  const rate = Number(localStorage.getItem("ttsRate")) || 0.9;
  const rateLabel = el("span", { class: "dim small" }, `${rate.toFixed(2)}x`);
  const voiceSel = el("select", {
    onchange: (e) => { localStorage.setItem("ttsVoice", e.target.value); toast("音色已保存"); },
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
  onVoicesReady(refreshVoices); // 语音表在 Safari/iOS 上异步加载，就绪后补一次
  view.append(el("div", { class: "card set-group" },
    el("h3", {}, "朗读"),
    voiceLine,
    el("label", { class: "inline" }, "语速 ",
      el("input", {
        type: "range", min: "0.5", max: "1.3", step: "0.05", value: String(rate),
        oninput: (e) => {
          const v = Number(e.target.value);
          localStorage.setItem("ttsRate", String(v));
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
      el("button", { onclick: backup }, "导出进度"),
      el("button", { onclick: restore }, "导入进度"),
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
        toast("已清空");
        setTimeout(() => location.reload(), 600);
      },
    }, "清空学习进度"),
  ));
}

async function backup() {
  const text = await exportProgress();
  const blob = new Blob([text], { type: "application/json" });
  const a = el("a", { href: URL.createObjectURL(blob), download: `jpstudy-${new Date().toISOString().slice(0, 10)}.json` });
  a.click();
  toast("已导出");
}

function restore() {
  const input = el("input", { type: "file", accept: "application/json" });
  input.addEventListener("change", async () => {
    const f = input.files[0];
    if (!f) return;
    try {
      const n = await importProgress(await f.text());
      toast(`导入 ${n} 张卡片`);
      setTimeout(() => location.reload(), 800);
    } catch (e) {
      alert(`导入失败：${e.message}`);
    }
  });
  input.click();
}
