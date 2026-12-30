import { el } from "../core/dom.js";
import { episodePlayer, townNav } from "../aoba.js";
import { radio, radioIds, photos } from "../domain/radio.js";
import { episodePlan } from "../domain/aoba.js";
import { readTown, saveTown } from "../storage/aoba.js";
import { journeyControls, listening, note, pair, voice, ja, cue } from "./travel-ui.js";
import { tea, teaIds, letters } from "../domain/tea.js";
import { finalePlayer, teaMemory, teaNotes, timeline } from "./tea-finale.js";
import { teaArt } from "./tea-art.js";
import { teaSounds } from "./tea-sounds.js";
import { radioArt } from "./radio-art.js";

function memory(id, v) {
  if (id === "u092" && v.u091) return v.u091 === "window" ? "你刚翻过那张窗边的照片。" : "刚才那张合影里，连老师都站着。";
  if (id === "u093" && v.u092) return v.u092 === "ask" ? "澪答应先在小群里看。" : "听你说还没发出去，澪松了口气。";
  if (id === "u094" && v.u093) return v.u093 === "river" ? "听你说起河边的照片，朋友也想试试。" : "你说起和家人去海边的往事，朋友也想留下旅行照。";
  if (id === "u095" && v.u094) return v.u094 === "look" ? "你们一起看过了窗边的光。" : "你陪朋友慢慢试拍了一回。";
  if (id === "u096" && v.u095) return v.u095 === "sky" ? "聊完天空的颜色，你们又翻回合影。" : "聊完清晨的光，你们又翻回合影。";
  if (id === "u097" && v.u096) return v.u096 === "friend" ? "你想见的那位朋友还没回音。" : "你惦记着合影时那阵笑声。";
  if (id === "u101" && v.u100) return "刚才面对朋友，这次要换一种口气。";
  if (id === "u104" && v.u103) return v.u103 === "ask" ? "你们约好每次先问本人。" : "你们约好先讲清声音的用途。";
  if (id === "u108" && v.u096) return "私信里你最惦记的是「" + radio.u108.choices[v.u096][0] + "」。";
  if (id === "u112") return (v.u105 === "wait" ? "第二天，拍照的朋友回信了「僕の声、使ってもいいよ」。他同意播出自己喊大家看镜头的那一句。" : "今天只用你自己的旁白。")
    + "第一句从「" + radio.u108.choices[episodePlan(v).topic][0] + "」说起。";
  if (id === "u114" && v.u113) return v.u113 === "meet" ? "刚遇见的常客请你坐到窗边。" : "等了十分钟，咲又打开了收音机。";
  if (id === "u116" && v.u115) return v.u115 === "door" ? "先把注意力放在门响上。" : "这次先听店员说什么。";
  if (id === "u119" && v.u118) return v.u118 === "rain" ? "你挑中了雨中的门响。" : "你挑中了那声「いらっしゃいませ」。";
  if (id === "u123" && v.u122) return v.u122 === "check" ? "澪说回老家只是她的猜测。" : "告别是你的听感。";
  if (id === "u124" && v.u123) return v.u123 === "source" ? "你还在找群里消息的出处。" : "发消息的人没到过店里。";
  return teaMemory(id, v);
}

function notebook(id, visits) {
  if (id === "u113") {
    const other = tea.u113.choices[visits.u113 === "meet" ? "loss" : "meet"];
    return el("details", { class: "small" }, el("summary", {}, "日记的第二行 · 换种心情说同一天"),
      voice(other[1]), note(other[2]));
  }
  if (id === "u124") return el("div", { class: "tea-memo" }, el("b", {}, "采访便签 · 待核实"),
    voice("もう、あの{音|おと}は{聞|き}けないね。"),
    note("常客只说以后听不到那个声音。群里有人说要关店，店主还没回答。"),
    el("a", { href: "#/unit/u122" }, "回听那半句 →"));
  if (id === "u102") {
    const reply = (unit, sample, who) => {
      const [, line, zh] = radio[unit].choices[visits[unit] || sample];
      return el("div", {}, note(who + (visits[unit] ? " · 你的回答" : " · 示例")), voice(line), note(zh));
    };
    return el("details", { class: "small" }, el("summary", {}, "短剧手账 · 换个对象怎么说"),
      reply("u100", "excuse", "面对朋友"), reply("u101", "train", "给老师回电"),
      note("同样是迟到，向朋友解释时可以带一点撒娇。给老师回电时，先道歉，再说明原因或补救办法。"));
  }
  if (id === "u107") return el("details", { class: "small" }, el("summary", {}, "试录手账 · 今晚能用的素材"),
    note("可用 · 自己讲述亲眼见到的事。"),
    note(visits.u105 === "wait" ? "待确认 · 拍照的朋友还没回复，明早再问。" : "暂不用 · 拍照的朋友还没回复，沿用自己的旁白。"),
    note("不播 · 集体笑声里有人听到自己会难为情，还没得到每个人的同意。"));
  if (id === "u109") return el("details", { class: "small" }, el("summary", {}, "再听一句 · さすが"),
    voice("さすが！", "mio"),
    "约好九点，八点半就到了，「さすが！」可以是在夸「真不愧是你」。九点半才来，朋友指着表笑着说同一句，也可能是在打趣。还得看当时的表情和关系。");
  return teaNotes(id, visits);
}

// 不保存练习中的临时判断。三张卡归对之后才进入回应选择。
function sortQuotes({ show, retry, button }, done) {
  const cards = [
    ["{実家|じっか}に{帰|かえ}るに{違|ちが}いないよ。", 2, "「に違いない」语气很强，回老家却只出现在澪的推断里。"],
    ["もう、あの{音|おと}は{聞|き}けないね。", 0, "这是常客留下的原话。能确认的是他说过这句话。"],
    ["まるで{別|わか}れの{言葉|ことば}のようだね。", 1, "「まるで～ようだ」在形容听上去很像告别。"],
  ];
  const labels = ["常客原话", "澪的听感", "澪的推断"];
  function turn(n) {
    if (n === cards.length) return done();
    const [line, category, hint] = cards[n];
    show(el("b", { class: "summer-tag" }, "给录音贴标签 · " + (n + 1) + " / 3"),
      voice(line), note("这句话属于哪一类？"),
      el("div", { class: "rail-pair tea-labels" }, labels.map((label, i) =>
        button(label, () => i === category ? turn(n + 1) : retry(hint)))));
  }
  turn(0);
}

export async function radioScene(id, signal) {
  let visits, episode, finale;
  try {
    const state = await readTown();
    visits = state.visits;
    finale = "finale" in state ? state.finale : undefined;
    episode = "episode" in state ? state.episode : undefined;
  } catch { return note("暂时读不到青叶町的手账，可以继续下方的情境对话。"); }
  if (signal.aborted) return null;
  const atTea = Object.hasOwn(tea, id);
  const stops = atTea ? tea : radio;
  const ids = atTea ? teaIds : radioIds;
  const art = atTea ? teaArt : radioArt;
  const stop = stops[id];
  const episodeEnd = id === "u112";
  const teaEnd = id === "u135";
  const sounds = id === "u114" ? teaSounds(signal) : null;
  let letter = visits.u117 || "warm";
  const first = id === "u091";
  const area = el("div", { class: "rail-area" });
  const status = el("div", { class: "shop-status", role: "status" });
  const picture = el("div", { class: "radio-picture" });
  if (sounds) area.addEventListener("click", event => {
    if (!sounds.panel.contains(event.target)) sounds.stop();
  }, true);
  const { button, retry, show, ask, confirm } = journeyControls(id, signal, area, status, saved => {
    visits = saved.visits;
    episode = saved.episode;
    finale = saved.finale;
    receipt();
  }, (id, choice) => saveTown({ id, choice }));
  const keys = Object.keys(stop.choices);
  const index = ids.indexOf(id);
  function open(photo = visits.u090 || "window") {
    const reading = id === "u121";
    const question = first ? photos[photo] : reading ? letters[letter] : stop;
    picture.replaceChildren(art(id, first ? { ...visits, u091: photo } : reading ? { ...visits, u117: letter } : visits));
    const source = !visits.u090 ? "样例合影" : visits.u090 === photo ? "第 090 课的合影" : "另一种拍法";
    show(first ? pair(...keys.map(key => {
      const b = button(stop.choices[key][0], () => open(key));
      b.setAttribute("aria-pressed", String(photo === key));
      return b;
    })) : null,
    note((first ? source + " · " : memory(id, visits)) + stop.intro),
    sounds?.panel,
    reading ? pair(...["warm", "loud"].map((key, i) => {
      const b = button(i ? "门边的信" : "窗边的信", () => { letter = key; open(); });
      b.setAttribute("aria-pressed", String(letter === key));
      return b;
    })) : null,
    id === "u122" ? listening("もう、あの{音|おと}は{聞|き}けないね。", "以后听不到那个声音了呢。", "常客的原话") : null,
    listening(question.audio[0], question.audio[1], stop.speaker + "的语音"),
    note(question.prompt), pair(...question.answers.map((text, i) => button(text, () => {
      if (i !== question.correct) return retry(question.hint);
      if (first) arrange(photo);
      else if (id === "u128") timeline({ show, retry, button }, select);
      else if (id === "u122") sortQuotes({ show, retry, button }, select);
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
    show(note(stop.task),
      teaEnd ? note("先试着自己说四到六句。你误会了什么，漏听了什么，谁确认了什么？最后说说这声音对你意味着什么。") : null,
      id === "u108" ? note("这次选中的问题会成为第一期片头的主题。") : null,
      pair(...keys.map(key => button(stop.choices[key][0], () => respond(key)))),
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
    const next = ids[index + 1];
    picture.replaceChildren(art(id, id === "u121" ? { ...visits, u117: letter } : visits));
    show(el("div", { class: "rail-record" }, el("b", {}, "已收进手账 · " + name),
      episodeEnd ? episodePlayer(visits, episode) : teaEnd ? finalePlayer(visits, finale, signal) : voice(line),
      episodeEnd || teaEnd ? null : el("details", { class: "small" }, el("summary", {}, "看译文"), zh)),
    cue(reply, translation, stop.respondent || stop.speaker),
    notebook(id, visits),
    id === "u096" ? el("a", { href: "#/aoba/home" }, "回公寓听这封私信 →") : null,
    episodeEnd ? listening("もう、あの{音|おと}は{聞|き}けないね。", "以后听不到那个声音了呢。", "茶屋的来信") : null,
    episodeEnd ? el("a", { href: "#/challenge/c08" }, "挑战「心」印 →") : null,
    episodeEnd ? el("a", { href: "#/unit/u113" }, "带着来信去木之叶茶屋 →") : null,
    note(episodeEnd ? "片头已保存在公寓的收音机里。下一期，我们去茶屋听听。"
      : teaEnd ? "第二期已保存到公寓。听完后，试着合上稿子再讲一遍。"
      : first && key === "smile" ? "也可以换张合影试试。下方课文示范窗边的拍法。" : "继续下方的情境对话，换个角色试着说一次。"),
    pair(button("再练一次", () => open()), el("a", { class: "btn", href: next ? "#/unit/" + next : "#/aoba/home" },
      next ? "下一站 · " + stops[next].place + " →" : atTea ? "回公寓听第二期 →" : "回公寓听片头 →")));
  }
  if (visits[id]) receipt();
  else open();
  return el("section", { class: "rail aoba-scene radio-scene", "aria-label": "青叶町电台 · " + stop.place },
    el("div", { class: "rail-head" }, el("div", {}, el("small", {}, "青葉町ラジオ　／　" + stop.jp),
      el("h3", {}, stop.place)), el("b", { class: "aoba-num" }, id.slice(1))),
    el("div", { class: "rail-body" }, picture, area, status), townNav(atTea ? "tea" : "radio"));
}
