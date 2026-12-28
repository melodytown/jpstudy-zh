import { el } from "../core/dom.js";
import { townNav } from "../aoba.js";
import { radio, radioIds, photos } from "../domain/radio.js";
import { readTown, saveTown } from "../storage/aoba.js";
import { journeyControls, listening, note, pair, voice, ja, cue } from "./travel-ui.js";
import { radioArt } from "./radio-art.js";

function memory(id, v) {
  if (id === "u092" && v.u091) return v.u091 === "window" ? "你刚翻过那张窗边的照片。" : "刚才那张合影里，连老师都站着。";
  if (id === "u093" && v.u092) return v.u092 === "ask" ? "澪答应先在小群里看。" : "听你说还没发出去，澪松了口气。";
  if (id === "u094" && v.u093) return v.u093 === "river" ? "听你说起河边的照片，朋友也想试试。" : "你说起和家人去海边的往事，朋友也想留下旅行照。";
  if (id === "u095" && v.u094) return v.u094 === "look" ? "你们一起看过了窗边的光。" : "你陪朋友慢慢试拍了一回。";
  if (id === "u096" && v.u095) return v.u095 === "sky" ? "聊完天空的颜色，你们又翻回合影。" : "聊完清晨的光，你们又翻回合影。";
  return "";
}

export async function radioScene(id, signal) {
  let visits;
  try { ({ visits } = await readTown()); }
  catch { return note("暂时读不到青叶町的手账，可以继续下方的情境对话。"); }
  if (signal.aborted) return null;
  const stop = radio[id];
  const first = id === "u091";
  const area = el("div", { class: "rail-area" });
  const status = el("div", { class: "shop-status", role: "status" });
  const picture = el("div", { class: "radio-picture" });
  const { button, retry, show, ask, confirm } = journeyControls(id, signal, area, status, saved => {
    visits = saved.visits;
    receipt();
  }, (id, choice) => saveTown({ id, choice }));
  const keys = Object.keys(stop.choices);
  const index = radioIds.indexOf(id);
  function open(photo = visits.u090 || "window") {
    const question = first ? photos[photo] : stop;
    picture.replaceChildren(radioArt(id, first ? { ...visits, u091: photo } : visits));
    const source = !visits.u090 ? "样例合影" : visits.u090 === photo ? "第 090 课的合影" : "另一种拍法";
    show(first ? pair(...keys.map(key => {
      const b = button(stop.choices[key][0], () => open(key));
      b.setAttribute("aria-pressed", String(photo === key));
      return b;
    })) : null,
    note((first ? source + " · " : memory(id, visits)) + stop.intro),
    listening(question.audio[0], question.audio[1], stop.speaker + "的语音"),
    note(question.prompt), pair(...question.answers.map((text, i) => button(text, () => {
      if (i !== question.correct) return retry(question.hint);
      if (first) arrange(photo);
      else select();
    }))));
  }
  function arrange(key) {
    const parts = photos[key].chunks;
    const line = el("div", { class: "radio-line jp", lang: "ja", "aria-live": "polite" });
    let pos = 0;
    const chips = [2, 0, 3, 1].map(n => {
      const b = button(ja(parts[n]), () => {
        if (n !== pos) return retry(pos === 0 ? "先用「だから」接住刚听到的原因。" : stop.why);
        status.textContent = "";
        b.disabled = true;
        line.append(ja(parts[pos++]));
        if (pos === parts.length) show(note("现在想通了。听听这句话，再把它收进手账。"), voice(parts.join("")),
          pair(button("重新拼句", () => arrange(key)), button("记下这句话", () => confirm(key), "rail-primary")));
      });
      return b;
    });
    show(note(key === "window" ? "难怪大家都在窗边。按顺序点词块。" : "难怪大家都站着。按顺序点词块。"),
      line, el("div", { class: "rail-pair radio-chips" }, chips), button("回到合影", () => open(key)));
  }
  function select() {
    show(note(stop.task), pair(...keys.map(key => button(stop.choices[key][0], () => respond(key)))),
      button("再听一次", () => open()));
  }
  function respond(key) {
    const [name, right, , other] = stop.choices[key];
    const flip = (index + keys.indexOf(key)) % 2;
    show(el("b", { class: "summer-tag" }, name), note("哪一句最能传达你的意思？"),
      ask(flip ? [other, right] : [right, other], right, stop.why, () => confirm(key)),
      button("换个说法", select));
  }
  function receipt() {
    const key = visits[id];
    const [name, line, zh, , reply, translation] = stop.choices[key];
    const next = radioIds[index + 1];
    picture.replaceChildren(radioArt(id, visits));
    show(el("div", { class: "rail-record" }, el("b", {}, "已收进手账 · " + name), voice(line),
      el("details", { class: "small" }, el("summary", {}, "看译文"), zh)),
    cue(reply, translation, stop.respondent || stop.speaker),
    note(!next ? "私信已收进公寓的收音机。咲提议把照片背后的故事讲给青叶町的听众。"
      : first && key === "smile" ? "也可以换张合影试试。下方课文示范窗边的拍法。" : "继续下方的情境对话，换个角色试着说一次。"),
    pair(button("再练一次", () => open()), el("a", { class: "btn", href: next ? "#/unit/" + next : "#/aoba/home" },
      next ? "下一站 · " + radio[next].place + " →" : "回公寓听私信 →")));
  }
  if (visits[id]) receipt();
  else open();
  return el("section", { class: "rail aoba-scene radio-scene", "aria-label": "青叶町电台 · " + stop.place },
    el("div", { class: "rail-head" }, el("div", {}, el("small", {}, "青葉町ラジオ　／　" + stop.jp),
      el("h3", {}, stop.place)), el("b", { class: "aoba-num" }, id.slice(1))),
    el("div", { class: "rail-body" }, picture, area, status), townNav("radio"));
}
