import { exhibitIds } from "./domain/exhibit.js";
import { tea, teaIds } from "./domain/tea.js";
import { finalePlayer } from "./components/tea-finale.js";
import { teaArt } from "./components/tea-art.js";
import { radio, radioIds } from "./domain/radio.js";
import { radioArt } from "./components/radio-art.js";
import { exhibitArt } from "./components/exhibit-art.js";
import { northIds } from "./domain/north.js";
import { detourIds } from "./domain/detour.js";
import { ticket, itinerary } from "./components/north-art.js";
import { el } from "./core/dom.js";
import { episodePlan, town, defaults, furnishings, streetIds, summerIds, outingIds } from "./domain/aoba.js";
import { readTown, saveTown } from "./storage/aoba.js";
import { readJourney } from "./storage/rail.js";
import { readTrip } from "./storage/market.js";
import { apartment, townMap, fabrics } from "./components/aoba-art.js";
import { summerArt, summerMap } from "./components/summer-art.js";
import { outingMap, postcard } from "./components/outing-art.js";
import { playText } from "./services/audio.js";
import { cue, plain, voice } from "./components/travel-ui.js";

export function townNav(current = "") {
  return el("nav", { class: "aoba-nav", "aria-label": "青叶町" },
    [["map", "#/aoba", "街区地图"], ["summer", "#/aoba/summer", "夏夜茶会"], ["outing", "#/aoba/outing", "夏日远足"], ["north", "#/aoba/north", "北海道之约"],
      ["detour", "#/aoba/detour", "临时改道"], ["exhibit", "#/aoba/exhibit", "摄影展"], ["radio", "#/aoba/radio", "青叶町电台"],
      ["tea", "#/aoba/tea", "木之叶茶屋"], ["home", "#/aoba/home", "我的公寓"],
      current === "tea" ? ["units", "#/units/c09", "第九篇课程"] : current === "radio" ? ["units", "#/units/c08", "第四幕课程"]
        : ["units", current === "exhibit" ? "#/units/c07" : current === "north" || current === "detour" ? "#/units/c06" : "#/units/c05", "第三幕课程"]]
      .map(([key, href, name]) => el("a", { href, "aria-current": current === key ? "page" : null }, name)));
}

const townIds = Object.keys(town);
const districts = {
  tea: { title: "青叶町电台 · 最后一声门响", ids: teaIds, draw: () => null, href: "#/challenge/c09", link: "挑战「語」印",
    intro: "一封只说了半句的来信，把你们带回木之叶茶屋。听雨声、读两位常客的信，重听被漏掉的后半句，给第二期节目写一段更正。" },
  radio: { title: "青叶町电台 · 照片里听不见的声音", ids: radioIds, draw: () => null, href: "#/challenge/c08", link: "挑战「心」印",
    intro: "摄影展结束了，澪却不想马上分享合影。和咲一起听留言、排短剧，为第一期节目选一段开场白。每一站都可以单独开始。" },
  exhibit: { title: "青叶町摄影展", ids: exhibitIds, draw: () => null, href: "#/challenge/c07", link: "挑战「礼」印",
    intro: "从北海道回来的路上，咲想把旅行照片办成展览。选一幅画进入场景，听懂一句话，再决定你想怎样回应。" },
  north: { title: "北海道之约", ids: northIds, draw: ticket, href: "#/aoba/detour", link: "继续去酒店",
    intro: "选一座城市，和咲一起去找澪。旅行票会记下每一站的决定。车站出口和行程为课堂情境。" },
  detour: { title: "临时改道", ids: detourIds, draw: itinerary, href: "#/challenge/c06", link: "挑战「医」印",
    intro: "在北海道住一晚。咲临出门时不太舒服，陪她核实门诊，再和澪约好返程见面的地方。班次和门诊均为虚构练习。" },
  map: { title: "青叶町", ids: streetIds, draw: townMap, href: "#/aoba/summer", link: "去夏夜茶会",
    intro: "点建筑进入对应的日语场景。到访记录与课程完成进度分开保存。" },
  summer: { title: "夏夜茶会", ids: summerIds, draw: summerMap, href: "#/aoba/outing", link: "出发去远足",
    intro: "沿河走过六站，和邻居咲（さき）一起筹备茶会。点地点可以跳到任意一站。" },
  outing: { title: "夏日远足", ids: outingIds, draw: outingMap, href: "#/challenge/c05", link: "挑战「縁」印",
    intro: "从公园门口沿河走到湖边，挑一张喜欢的照片，寄给陪你度过这个夏天的人。" },
};
const lessonLink = (id, text) => el("a", { href: "#/unit/" + id }, text + " →");

const segments = {
  u113: "01　茶屋收音 · 雨声里的三秒钟",
  u118: "02　剪辑室 · 一句话有几种听法",
  u122: "03　告别传言 · 还有什么没听到",
  u125: "04　回到现场 · 听完后半句",
  u129: "05　写更正稿 · 事实和感受",
  u132: "06　第二期开播 · 门换了，茶还在",
  u091: "01　散场之后 · 给澪的私信",
  u097: "02　第二天 · 换个对象怎么说",
  u103: "03　电台试录 · 能播出哪些声音",
  u108: "04　第一期开播 · 照片背后的故事",
};

function district(state, route) {
  const { ids, draw, href, link, intro } = districts[route];
  const { visits } = state;
  const illustrated = ["tea", "radio", "exhibit"].includes(route);
  const next = ids.find(id => !visits[id]);
  return el("section", { class: "aoba-hub" },
    draw(visits),
    el("div", { class: "aoba-banner" },
      el("b", {}, (route === "north" ? "行程 " : "已到访 ") + ids.filter(id => visits[id]).length + " / " + ids.length),
      next ? lessonLink(next, "去" + town[next].place)
        : el("a", { href }, link + " →")),
    el("p", { class: "small dim" }, intro),
    el("div", { class: illustrated ? "aoba-directory exhibit-grid" : "aoba-directory" }, ids.flatMap(id => [
      segments[id] ? el("h3", {}, segments[id]) : null,
      el("a", { href: "#/unit/" + id },
        route === "tea" ? teaArt(id, visits) : route === "exhibit" ? exhibitArt(id, visits) : route === "radio" ? radioArt(id, { ...visits, u091: visits.u091 || visits.u090 }) : null,
        el("span", { class: "aoba-num" }, id.slice(1)),
        el("b", {}, town[id].goal), el("small", { class: visits[id] ? "visited" : "" }, visits[id] ? "已到访" : town[id].place))])));
}

const leads = {
  laugh: ["みんなが{笑|わら}った{理由|りゆう}、{知|し}っていますか。", "大家知道当时为什么笑吗？"],
  friend: ["この{写真|しゃしん}を{撮|と}ってくれたのは、{私|わたし}たちの{友達|ともだち}です。", "帮我们拍下这张照片的是我们的朋友。"],
  signal: ["{手|て}を{上|あ}げたら、みんなで{笑|わら}う{約束|やくそく}でした。", "说好一举手，大家就一起笑。"],
};

export function episodePlayer(visits, episode = episodePlan(visits)) {
  const approved = episode.source === "wait";
  const [, last, translation] = radio.u112.choices[visits.u112];
  const lines = [leads[episode.topic], approved
    ? ["はい、こっちを{見|み}て！", "来，看这边！"]
    : ["その{時|とき}、{先生|せんせい}が{突然踊|とつぜんおど}り{始|はじ}めました。", "就在那时，老师突然跳起舞来。"],
    [last, translation]];
  return el("div", { class: "radio-episode" },
    el("b", {}, "第一期 · 照片里听不见的声音"),
    el("button", { class: "ghost", onclick: () => playText(lines.map(([ja]) => plain(ja)).join("")) }, "▶ 连听三句"),
    lines.map(([ja, zh], i) => el("div", {}, el("small", {}, i === 1 && approved ? "拍照的朋友 · 已获同意" : "我的旁白"),
      voice(ja, i === 1 && approved ? "male" : "default"),
      el("details", { class: "small" }, el("summary", {}, "看译文"), zh))));
}

async function home(state, signal) {
  const [rail, market] = await Promise.all([readJourney().catch(() => null), readTrip().catch(() => null)]);
  const memories = { photo: rail?.u039, card: market?.orders.u031 };
  const room = el("div", { class: "aoba-room" });
  const message = el("div", { class: "small", role: "status" });
  const buttons = [];
  function draw() {
    room.replaceChildren(apartment(state.room, state.visits, memories));
    for (const { key, value, btn } of buttons) {
      btn.setAttribute("aria-pressed", String((state.room[key] ?? defaults[key]) === value));
    }
  }
  async function set(key, value) {
    try {
      state = await saveTown(null, { [key]: value });
      if (!signal?.aborted) {
        draw();
        message.textContent = "已保存 · " + furnishings[key][value];
      }
    } catch { message.textContent = "这次布置未保存，请重试。"; }
  }
  const controls = el("div", { class: "aoba-options" });
  for (const [key, title] of [["desk", "家具"], ["curtains", "窗帘"], ["rug", "地毯"]]) {
    controls.append(el("div", { class: "aoba-choice", role: "group", "aria-label": title },
      el("b", {}, title), Object.entries(furnishings[key]).map(([value, name]) => {
        const btn = el("button", { onclick: () => set(key, value) },
          key === "desk" ? null : el("i", { style: "background:" + fabrics[value] }), name);
        buttons.push({ key, value, btn });
        return btn;
      })));
  }
  draw();
  const collection = el("div", { class: "aoba-collection" });
  if (memories.card) collection.append(lessonLink("u031", "木の葉 · 茶屋明信片"));
  if (memories.photo) collection.append(lessonLink("u039", "海岸之旅 · 家庭相册"));
  for (const id of townIds) {
    const key = state.visits[id];
    if (!key) continue;
    const [label, jp, zh] = town[id].choices[key];
    collection.append(el("details", {},
      el("summary", {}, id.slice(1) + "　" + label),
      voice(jp), el("p", { class: "small" }, zh), lessonLink(id, "重回" + town[id].place)));
  }
  const count = collection.childElementCount;
  if (!count) collection.append(el("p", { class: "small dim" },
    "带回来的物品和说过的日语会收在这里。", lessonLink("u042", "去挑第一件礼物")));
  const question = tea.u124.choices[state.visits.u124];
  const letter = radio.u096.choices[state.visits.u096];
  const snack = state.visits.u044;
  const greeting = snack === "cake" ? ["ケーキ、おいしそうですね。", "蛋糕看起来真好吃。"]
    : snack === "bread" ? ["パンのいいにおいがしますね。", "面包真香啊。"]
    : ["すてきな{部屋|へや}ですね。", "房间真漂亮。"];
  return el("section", { class: "aoba-hub" }, room,
    state.visits.u047 && !state.visits.u053 ? cue("おじゃまします！　" + greeting[0], "打扰啦！" + greeting[1]) : null,
    controls, message,
    state.visits.u135 ? el("section", { class: "summer-print" }, teaArt("u135", state.visits),
      finalePlayer(state.visits, state.finale, signal), lessonLink("u135", "重录第二期")) : null,
    question ? el("section", { class: "summer-print tea-question" }, teaArt("u124", state.visits),
      el("b", {}, "采访便签 · " + question[0]), voice(question[1]),
      el("details", { class: "small" }, el("summary", {}, "看译文"), question[2]),
      lessonLink("u124", "改写问题")) : null,
    state.visits.u112 ? el("section", { class: "summer-print" }, radioArt("u112", state.visits),
      episodePlayer(state.visits, state.episode), lessonLink("u112", "重录片头")) : null,
    letter ? el("section", { class: "summer-print radio-letter" }, radioArt("u096", state.visits),
      el("b", {}, "青叶町电台 · 给澪的私信"), voice(letter[1]), cue(letter[4], letter[5]),
      lessonLink("u096", "换一句私信")) : null,
    northIds.some(key => state.visits[key]) ? ticket(state.visits, true) : null,
    state.visits.u090 ? el("section", { class: "summer-print" }, exhibitArt("u090", state.visits),
      lessonLink("u090", "青叶町摄影展 · 谢幕合影")) : null,
    detourIds.some(key => state.visits[key]) ? itinerary(state.visits, true) : null,
    state.visits.u057 ? postcard(state.visits) : null,
    state.visits.u053 ? el("section", { class: "summer-print" },
      summerArt("u053", state.visits),
      el("b", {}, "青叶町的夏天 · " + town.u053.choices[state.visits.u053][0]),
      el("div", { class: "small" }, (state.visits.u053 === "duet" ? "澪和我　／　" : "澪、咲和我　／　") + (state.visits.u050 === "coffee" ? "冰咖啡" : state.visits.u050 ? "冰红茶" : "夏夜茶会")),
      lessonLink("u053", "重温桥边之约")) : null,
    el("h3", {}, "我的收藏 · " + count), collection,
    lessonLink("u043", "回到搬家那天"));
}

export async function render(view, { id, signal }) {
  const state = await readTown();
  const inside = id === "home";
  const route = id || "map";
  const body = inside ? await home(state, signal) : district(state, route);
  if (signal.aborted) return;
  view.append(el("div", { class: "kicker" }, route === "radio" || route === "tea" ? "第四幕　情绪捕手　／　青葉町" : route === "north" || route === "detour" ? "第三幕　街角住民　／　北海道" : "第三幕　街角住民　／　青葉町"),
    el("h1", { class: "page" }, inside ? "我的公寓" : districts[route].title),
    townNav(route), body);
}
