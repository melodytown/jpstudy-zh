import { el } from "./core/dom.js";
import { town, defaults, furnishings } from "./domain/aoba.js";
import { readTown, saveTown } from "./storage/aoba.js";
import { readJourney } from "./storage/rail.js";
import { readTrip } from "./storage/market.js";
import { apartment, townMap, fabrics } from "./components/aoba-art.js";
import { cue, voice } from "./components/travel-ui.js";

export function townNav(current = "") {
  return el("nav", { class: "aoba-nav", "aria-label": "青叶町" },
    [["map", "#/aoba", "街区地图"], ["home", "#/aoba/home", "我的公寓"], ["units", "#/units/c05", "第三幕课程"]]
      .map(([key, href, name]) => el("a", { href, "aria-current": current === key ? "page" : null }, name)));
}

const ids = Object.keys(town);
const lessonLink = (id, text) => el("a", { href: "#/unit/" + id }, text + " →");

function district(state) {
  const { visits } = state;
  const next = ids.find(id => !visits[id]);
  return el("section", { class: "aoba-hub" },
    townMap(visits),
    el("div", { class: "aoba-banner" },
      el("b", {}, "已到访 " + Object.keys(visits).length + " / 6"),
      next ? lessonLink(next, "去" + town[next].place) : el("a", { href: "#/aoba/home" }, "回家看纪念品 →")),
    el("p", { class: "small dim" }, "点建筑进入对应的日语场景。到访记录与课程完成进度分开保存。"),
    el("div", { class: "aoba-directory" }, ids.map(id =>
      el("a", { href: "#/unit/" + id },
        el("span", { class: "aoba-num" }, id.slice(1)),
        el("b", {}, town[id].goal), el("small", { class: visits[id] ? "visited" : "" }, visits[id] ? "已到访" : town[id].place)))));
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
  for (const id of ids) {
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
  const snack = state.visits.u044;
  const greeting = snack === "cake" ? ["ケーキ、おいしそうですね。", "蛋糕看起来真好吃。"]
    : snack === "bread" ? ["パンのいいにおいがしますね。", "面包真香啊。"]
    : ["すてきな{部屋|へや}ですね。", "房间真漂亮。"];
  return el("section", { class: "aoba-hub" }, room,
    state.visits.u047 ? cue("おじゃまします！　" + greeting[0], "打扰啦！" + greeting[1]) : null,
    controls, message,
    el("h3", {}, "我的收藏 · " + count), collection,
    lessonLink("u043", "回到搬家那天"));
}

export async function render(view, { id, signal }) {
  const state = await readTown();
  const inside = id === "home";
  const body = inside ? await home(state, signal) : district(state);
  if (signal.aborted) return;
  view.append(el("div", { class: "kicker" }, "第三幕　街角住民　／　青葉町"),
    el("h1", { class: "page" }, inside ? "我的公寓" : "青叶町"),
    townNav(inside ? "home" : "map"), body);
}
