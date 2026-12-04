// 五十音表：清音/浊音/半浊音/拗音 × 平假名/片假名（路由视图）
import { el, getJSON, speak, japaneseVoice, TTS_HINT } from "./lib.js";

const GROUPS = ["清音", "濁音", "半濁音", "拗音"];

export async function render(view) {
  const kana = await getJSON("data/kana.json");
  let script = localStorage.getItem("kanaScript") ?? "hira";

  view.textContent = "";
  view.append(el("h1", { class: "page" }, "五十音"));

  const tabs = el("div", { class: "row" });
  const grids = el("div", {});
  const renderGrids = () => {
    for (const b of tabs.children) b.classList.toggle("primary", b.dataset.script === script);
    grids.textContent = "";
    for (const g of GROUPS) {
      const items = kana.filter((k) => k.group === g);
      if (!items.length) continue;
      grids.append(el("h2", {}, g, el("span", { class: "dim small" }, `　${items.length} 个`)));
      grids.append(el("div", { class: "kana-grid" },
        items.map((k) => el("div", { class: "kana", onclick: () => speak(k[script]) },
          el("div", { class: "k jp" }, k[script]),
          el("div", { class: "a" }, k.roma),
        )),
      ));
    }
  };

  for (const [key, label] of [["hira", "平假名"], ["kata", "片假名"]]) {
    tabs.append(el("button", { "data-script": key, onclick: () => { script = key; localStorage.setItem("kanaScript", key); renderGrids(); } }, label));
  }
  const voice = japaneseVoice();
  view.append(tabs, el("div", { class: "dim small", style: "margin-top:8px" },
    voice ? `点假名可朗读（系统语音：${voice.name}）` : "点假名可朗读，但需要先安装日语语音"));
  if (!voice) {
    view.append(el("div", { class: "card small", style: "margin-top:10px" },
      el("div", {}, "当前系统没有日语语音，点了不会出声。"),
      el("div", { class: "dim", style: "margin-top:4px" }, TTS_HINT)));
  }
  view.append(grids);
  renderGrids();
}
