// 设置（路由视图）：朗读语速/音色、进度备份、数据概况
import { el, speak, japaneseVoice, TTS_HINT, toast } from "./lib.js";
import { stats, completedUnits, exportProgress, importProgress, clearProgress } from "./srs.js";

export async function render(view) {
  const [st, done] = await Promise.all([stats(), completedUnits()]);

  view.append(
    el("div", { class: "kicker" }, "せってい · 设置"),
    el("h1", { class: "page" }, "设置"),
  );

  // —— 朗读 ——
  const voice = japaneseVoice();
  const rate = Number(localStorage.getItem("ttsRate")) || 0.9;
  const rateLabel = el("span", { class: "dim small" }, `${rate.toFixed(2)}x`);
  const voiceSel = el("select", {
    onchange: (e) => { localStorage.setItem("ttsVoice", e.target.value); toast("音色已保存"); },
  });
  if (typeof speechSynthesis !== "undefined") {
    for (const v of speechSynthesis.getVoices().filter((v) => /^ja([-_]|$)/i.test(v.lang))) {
      voiceSel.append(el("option", { value: v.name, selected: voice?.name === v.name ? "" : undefined }, v.name));
    }
  }
  view.append(el("div", { class: "card set-group" },
    el("h3", {}, "朗读"),
    el("div", { class: "d" }, voice ? `当前音色：${voice.name}` : TTS_HINT),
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
