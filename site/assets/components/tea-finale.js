import { el } from "../core/dom.js";
import { tea, finalePlan } from "../domain/tea.js";
import { playText } from "../services/audio.js";
import { listening, note, plain, voice } from "./travel-ui.js";
import { teaSounds } from "./tea-sounds.js";

const missed = "{明日|あした}、{新|あたら}しいドアに{変|か}えるんだって。";
const original = "もう、あの{音|おと}は{聞|き}けないね。";
const followUp = {
  owner: "你私下问了店主“最后一次”指什么，没有向大家转发关店的猜测。",
  group: "你先在群里问了消息的出处，没有把关店的猜测当成事实转发。",
};
const listeners = {
  warm: ["{窓|まど}の{近|ちか}くのお{客|きゃく}さんは、あの{音|おと}を{聞|き}くと{安心|あんしん}したそうです。", "窗边的客人说，听到那声音就觉得安心。"],
  loud: ["ドアの{近|ちか}くでは、あの{音|おと}に{困|こま}る{人|ひと}もいました。", "坐在门边，也有客人觉得那声音让人为难。"],
  both: ["あの{音|おと}が{好|す}きな{人|ひと}もいれば、{困|こま}る{人|ひと}もいました。", "有人喜欢那个声音，也有人觉得困扰。"],
};
const credits = {
  sample: "示范片尾 · 店主同意播出这一句招呼。也可以先去第 132 课选材。",
  door: "店主许可 · 只用三秒门响，不含人声。",
  welcome: "店主许可 · 只用店主说的那句招呼。",
};

export function teaMemory(id, v) {
  if (id === "u125" || id === "u128") {
    if (!v.u124) return "16:40 的原始留言只说「もう、あの音は聞けないね」。";
    if (id === "u125") return followUp[v.u124];
    return v.u124 === "owner" ? "你要核实“最后一次”指的是什么。" : "群友说消息来自常客。再听店主怎么说。";
  }
  if (id === "u126" && v.u125) return v.u125 === "wait" ? "等回信的工夫，咲又翻出了原声。" : "消息还留在草稿里，先看看原声。";
  if (id === "u133" && v.u132) return credits[v.u132];
  if (id === "u135") {
    const { listener, clip } = finalePlan(v);
    const target = listener === "warm" ? "窗边的客人" : listener === "loud" ? "门边的客人" : "两位常客";
    return "本期回应" + target + "。" + credits[clip];
  }
  return "";
}

// 先听店主回电，再补听旧录音。两种来源承担不同的核实任务。
export function timeline({ show, retry, button }, next) {
  const events = ["准备重听", "接到店主电话", "补听常客的后半句"];
  const order = el("div", { class: "tea-memo", role: "status" }, "先发生了什么？");
  let pos = 0;
  const cards = [2, 0, 1].map(i => {
    const b = button(events[i], () => {
      if (i !== pos) return retry(pos ? "店主来电打断了播放，通话结束后才继续听。" : "先看手指什么时候移向播放键。");
      b.disabled = true;
      order.textContent = events.slice(0, ++pos).join(" → ");
      if (pos === events.length) compare();
      else retry("");
    });
    return b;
  });
  function compare() {
    show(note("哪一句能直接确认明天是否营业？"),
      button("常客 · " + plain(missed), () => retry("「んだって」在转述换门的消息，没说开不开店。")),
      button("店主 · 店は明日も開いていますよ。", next, "ghost"));
  }
  show(el("b", {}, "挂断电话，继续播放 · 00:06 → 00:12"),
    listening(original + missed, "以后听不到那个声音了呢。听说明天要换一扇新门。", "常客的完整留言"),
    note("把刚才做的三件事按顺序点出来。"), order, el("div", { class: "rail-pair tea-sequence" }, cards));
}

export function teaNotes(id, visits) {
  if (id === "u125" && visits.u124) return el("details", { class: "small" },
    el("summary", {}, "翻看第 124 课的便签"), voice(tea.u124.choices[visits.u124][1]));
  if (id === "u128") return el("div", { class: "tea-memo" }, el("b", {}, "采访便签 · 已核实"),
    note("常客转述了换门的事。店主亲口确认明天照常营业。"),
    voice(original + missed), voice(tea.u128.audio[0]));
  if (id === "u134") {
    const other = tea.u134.choices[visits.u134 === "host" ? "friend" : "host"];
    return el("details", { class: "small" }, el("summary", {}, "换个身份 · " + other[0]), voice(other[1]), note(other[2]));
  }
  if (id === "u135") return el("div", { class: "tea-memo" },
    el("b", {}, "木の葉 · 店门口的新告示"),
    voice("ドアを{変|か}える{間|あいだ}は、{右|みぎ}の{入|い}り{口|ぐち}から{入|はい}ってください。"),
    note("换门期间，请从右侧入口进入。"),
    el("a", { href: "#/challenge/c09" }, "挑战「語」印 →"),
    el("a", { href: "#/unit/u136" }, "下一幕 · 从城市里的规则开始 →"));
  return null;
}

export function finalePlayer(visits, plan, signal) {
  const { listener, clip, detail } = plan;
  const [, closing, zh] = tea.u135.choices[visits.u135];
  const lines = [
    ["误会", "{店|みせ}を{閉|し}めるのかと{思|おも}いました。", "我还以为茶屋要关门了。"],
    ["漏听的原因", ...tea.u131.choices[detail].slice(1, 3)],
    ["核实", "{店|みせ}の{人|ひと}に{聞|き}いたら、{変|か}わったのはドアだけでした。", "问过店里的人，才知道换的只有门。"],
    ["更正", "{店|みせ}は{今日|きょう}も{開|あ}いています。", "茶屋今天照常营业。"],
    ["常客来信", ...listeners[listener]],
    ["我的感受", closing, zh],
  ];
  const sound = clip === "door" ? teaSounds(signal, true) : null;
  const player = el("div", { class: "radio-episode tea-finale" },
    el("b", {}, "第二期 · 最后一声门响"),
    el("button", { class: "ghost", onclick: () => playText(lines.map(([, ja]) => plain(ja)).join("")) }, "▶ 连听六句更正稿"),
    lines.map(([title, ja, translation]) => el("div", {}, el("small", {}, title), voice(ja),
      el("details", { class: "small" }, el("summary", {}, "看译文"), translation))),
    el("div", { class: "tea-clip" }, note(credits[clip]), sound ? sound.panel : voice("いらっしゃいませ。"),
      clip === "sample" ? el("a", { href: "#/unit/u132" }, "去选片尾 →") : null));
  if (sound) player.addEventListener("click", e => { if (!sound.panel.contains(e.target)) sound.stop(); }, true);
  return player;
}
