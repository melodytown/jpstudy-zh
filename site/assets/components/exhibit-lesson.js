import { el } from "../core/dom.js";
import { townNav } from "../aoba.js";
import { exhibit, exhibitIds, exhibitLabel } from "../domain/exhibit.js";
import { readTown, saveTown } from "../storage/aoba.js";
import { journeyControls, listening, note, pair, voice } from "./travel-ui.js";
import { exhibitArt } from "./exhibit-art.js";

// 展览可以从任意一站开始。旧决定只用来补充背景，不限制这次的选择。
function memory(id, visits) {
  const label = key => exhibitLabel(visits, key);
  switch (id) {
    case "u074": return visits.u073 ? "澪刚在" + (visits.u073 === "east" ? "东口" : "北口") + "送你们上车。" : "从北海道回青叶町，车上聊起了办摄影展的事。";
    case "u075": return label("u074") && "昨天说的" + label("u074") + "还得问过老师才能定。";
    case "u076": return label("u075") && "你给老师看了澪" + (visits.u075 === "photo" ? "寄来的照片。" : "写的邀请函。");
    case "u077": return label("u076") && "按约定，你在下午" + label("u076") + "来到学校。";
    case "u079": return label("u078") && "你带来了新拍的" + label("u078") + "。";
    case "u081": return label("u080") && "加印的照片已经" + label("u080") + "。";
    case "u083": return label("u082") && (visits.u082 === "board" ? "你刚在黑板上写好谢词。" : "你刚摆好椅子。");
    case "u084": return label("u078") && "墙上挂着你拍的" + label("u078") + "。";
    case "u088": return label("u085") && "指路海报贴在" + label("u085") + "。";
    case "u089": return label("u088") && "澪从" + (visits.u088 === "front" ? "正门" : "侧门") + "进了会场。";
    case "u090": return visits.u084 === "group" ? "上次没拍成合影，今天正好补上。" : visits.u084 === "camera" ? "这回你记得带相机了。" : "";
  }
}

export async function exhibitScene(id, signal) {
  let visits;
  try { ({ visits } = await readTown()); }
  catch { return note("暂时无法读取摄影展手记，仍可以学习下方课程。"); }
  if (signal.aborted) return null;
  const stop = exhibit[id];
  const area = el("div", { class: "rail-area" });
  const status = el("div", { class: "shop-status", role: "status" });
  const art = exhibitArt(id, visits);
  const { button, show, ask, retry, confirm } = journeyControls(id, signal, area, status, saved => {
    visits = saved.visits;
    receipt();
  }, (id, choice) => saveTown({ id, choice }));
  const keys = Object.keys(stop.choices);
  function open() {
    show(note((memory(id, visits) || "") + stop.intro), listening(stop.audio[0], stop.audio[1], "现场对话"),
      note(stop.prompt), pair(...stop.answers.map((line, i) =>
        button(line, () => i === stop.correct ? select() : retry(stop.hint)))));
  }
  function select() {
    show(note(stop.task), pair(...keys.map(key => button(stop.choices[key][0], () => respond(key)))),
      button("再听一次", open));
  }
  function respond(key) {
    const [name, right, , other] = stop.choices[key];
    const flip = (exhibitIds.indexOf(id) + keys.indexOf(key)) % 2;
    show(el("b", { class: "summer-tag" }, name), note(stop.task),
      ask(flip ? [other, right] : [right, other], right, stop.why, () => confirm(key)),
      button("重新选择", select));
  }
  function receipt() {
    const [name, line, zh] = stop.choices[visits[id]];
    const next = exhibitIds[exhibitIds.indexOf(id) + 1];
    show(el("div", { class: "rail-record" }, el("b", {}, "已记入摄影展手记 · " + name), voice(line),
      el("details", { class: "small" }, el("summary", {}, "看译文"), zh)),
      note(next ? "继续下方的对话和练习，完成本课后再前往下一站。" : "合影已放进公寓的相册。完成下方练习后，可以挑战第三幕最后一枚「礼」印。"),
      pair(button("再练一次", open), el("a", { class: "btn", href: next ? "#/unit/" + next : "#/challenge/c07" },
        next ? "下一站 · " + exhibit[next].place + " →" : "挑战「礼」印 →")),
      !next ? el("a", { class: "small", href: "#/aoba/radio" }, "下一幕 · 去青叶町电台翻合影 →") : null);
  }
  if (visits[id]) receipt();
  else open();
  return el("section", { class: "rail aoba-scene exhibit-scene", "aria-label": "青叶町摄影展 · " + stop.place },
    el("div", { class: "rail-head" }, el("div", {}, el("small", {}, "青葉町　／　" + stop.jp),
      el("h3", {}, stop.place)), el("b", { class: "aoba-num" }, id.slice(1))),
    el("div", { class: "rail-body" }, art, area, status), townNav("exhibit"));
}
