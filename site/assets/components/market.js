import { el } from "../core/dom.js";
import { portrait } from "./mio-scene.js";
import { food } from "./menu-art.js";
import { readNotes } from "../storage/journal.js";
import { readTrip, saveTrip } from "../storage/market.js";
import { shops, menu, order, pieces, budget, ledger, yen } from "../domain/market.js";
import { speak } from "../services/tts.js";

// 只为本段场景的日语加注音，传给朗读服务的仍是原文。
const readings = { 二つ: "ふたつ", 一つ: "ひとつ", 何: "なに", 食: "た", 水: "みず", 欲: "ほ", 魚: "さかな", 肉: "にく",
  好: "す", 安: "やす", 高: "たか", 紅茶: "こうちゃ", 飲み物: "のみもの", 中: "なか", 一番: "いちばん",
  冷: "つめ", 茶: "ちゃ", 半分: "はんぶん", 切: "き", 皿: "さら", 並: "なら", 今日: "きょう", 一人: "ひとり",
  大丈夫: "だいじょうぶ", 心配: "しんぱい" };
const pattern = new RegExp("(" + Object.keys(readings).join("|") + ")", "g");
function ja(text) {
  return el("span", { class: "jp", lang: "ja" }, text.split(pattern).map(part =>
    readings[part] ? el("ruby", {}, part, el("rt", {}, readings[part])) : part));
}
const voice = text => el("button", { class: "shop-voice", title: "朗读日文", onclick: () => speak(text) }, "▶ ", ja(text));
const picture = key => el("span", { class: "food-art", html: food(key) });
const link = (id, label) => el("a", { href: "#/unit/" + id }, label + " →");
const countBag = bag => bag.bread + bag.cake + bag.orange;

function openLedger(host, orders, current) {
  const { balance, bag, receipts } = ledger(orders);
  const book = el("dialog", { class: "travel-book shop-book", "aria-label": "商店街手账" });
  const list = el("div", { class: "travel-list" });
  book.append(el("div", { class: "row" }, el("h2", {}, "商店街手账"), el("span", { class: "spacer" }),
    el("button", { class: "ghost", onclick: () => book.close() }, "关闭")),
    el("p", { class: "small" }, "今日预算 " + yen(budget) + "　已用 " + yen(budget - balance) + "　余 " + yen(balance)), list);
  list.append(el("b", {}, "随身背包 · " + countBag(bag) + " 件"),
    el("div", { class: "bag-list" }, Object.entries(bag).filter(([, n]) => n).map(([k, n]) =>
      el("div", {}, picture(k), menu[k][1] + " ×" + n)),
    !countBag(bag) ? "面包店和水果摊买的东西会放在这里。" : null));
  list.append(el("b", {}, "今日小票 · " + receipts.length + " / 6"));
  if (!receipts.length) list.append("用日语确认选择，小票就会收进手账。");
  for (const r of receipts) {
    const [time, , place] = shops[r.id];
    list.append(el("article", {}, el("a", { href: "#/unit/" + r.id, onclick: () => book.close() },
      time + "　" + place + (r.id === current ? " · 当前" : " ↗")),
    el("div", {}, r.label + "　" + yen(r.cost)), voice(r.line)));
  }
  const missing = Object.keys(shops).find(key => !orders[key]);
  const target = missing || "u027";
  if (target !== current) book.append(link(target, missing ? "去" + shops[missing][2] : "六站走完了 · 继续逛街"));
  host.append(book);
  book.addEventListener("close", () => book.remove(), { once: true });
  book.showModal();
}

function instructions(id, orders) {
  const lunch = order("u022", orders.u022), drink = orders.u025?.split(".")[1];
  switch (id) {
    case "u021": return "下午要和澪分蛋糕。面包和蛋糕都要买，一样两个，另一样一个。";
    case "u022": return (orders.u021 ? "把点心收好。" : "") + "选一份午餐和一杯饮料，告诉同伴你想吃什么、想要什么。";
    case "u023": return (lunch ? "刚点的" + lunch.label.split(" · ")[0] : "今天的午餐") + "送一份小菜。选你喜欢的，再委婉谢绝另一份。";
    case "u024": return "给下午茶带一个水果。看单价，挑便宜的，再换两个说法比较价格。";
    case "u025": return (orders.u024 ? "澪看见你买的橘子，问你想喝什么。" : "澪在「花」门口等你。") + "先二选一，再从三款里选最喜欢的。只买最后选的那杯。";
    case "u026": return (drink ? menu[drink][1] + "上桌了。" : "澪留了窗边的座位。") +
      (orders.u021 ? "取出早上买的一块蛋糕。" : "没带蛋糕也可以用店里的试吃装。") + "请店员先切成两半，再装盘。";
  }
}

export async function marketScene(id, signal) {
  const [time, shop, place, keys, question, translation] = shops[id];
  const card = el("section", { class: "market", "aria-label": "商店街 · " + place });
  let trip;
  try { trip = await readTrip(); }
  catch { return el("p", { class: "intro" }, "暂时无法打开手账，仍可继续学习下方课程。"); }
  const notes = id === "u021" && !trip.mode ? await readNotes().catch(() => ({})) : {};
  if (signal?.aborted) return card;
  let draft, busy = false;
  const body = el("div", { class: "shop-body" });
  const wallet = el("button", { class: "shop-wallet", "aria-haspopup": "dialog", onclick: () => openLedger(card, trip.orders, id) });
  const status = el("div", { class: "shop-status", role: "status" });
  const area = el("div", { class: "shop-area" });
  const control = (title, action, cls = "ghost") => el("button", { class: cls, onclick: () => { if (!busy) action(); } }, title);
  const primary = (text, fn) => control(text, fn, "shop-primary");
  const back = () => control("返回修改", edit);
  const hint = text => {
    const toggle = control(trip.mode === "guide" ? "以后默认收起" : "以后自动展开", () => {
      const guide = trip.mode !== "guide";
      save({ mode: guide ? "guide" : "solo" }, () => {
        toggle.textContent = guide ? "以后默认收起" : "以后自动展开";
        info.open = guide;
      });
    }, "shop-mode");
    const info = el("details", { class: "shop-hint" }, el("summary", {}, "澪的提示"), el("div", {}, text), toggle);
    info.open = trip.mode === "guide";
    return info;
  };
  const prompt = (jp, zh) => el("div", { class: "shop-prompt" }, voice(jp),
    el("details", {}, el("summary", {}, "看译文"), zh));
  card.append(el("div", { class: "shop-head" },
    el("div", {}, el("small", {}, "第 1 天　" + time + "　/　" + place), el("b", { class: "jp" }, shop)), wallet), body);
  function header() {
    const { balance, bag } = ledger(trip.orders);
    wallet.replaceChildren(el("strong", {}, "钱包 " + yen(balance)), el("small", {}, "背包 " + countBag(bag) + " · 手账 ↗"));
    body.replaceChildren(el("div", { class: "shop-lead" }, instructions(id, trip.orders)), area, status);
  }
  async function save(data, after) {
    if (busy) return;
    busy = true;
    status.textContent = "";
    try {
      trip = await saveTrip(data);
    } catch (e) {
      status.textContent = e.message.startsWith("还差") ? e.message : "手账保存失败，未扣款。请重试。";
      return;
    } finally { busy = false; }
    if (!signal?.aborted) after();
  }
  function setMode(mode) {
    save({ mode }, start);
  }
  function welcome() {
    header();
    const greeting = notes.u019 === 1 && notes["u020-b"] === 0 ? "那班十五分钟到站的公交，你还记得吧？"
      : notes.u019 !== 1 && notes.u020 === 1 ? "上次你说坐车只要一百日元。今天换你带路啦！" : "今天你带路。";
    body.replaceChildren(el("div", { class: "shop-letter" },
      el("span", { class: "mio-face", html: portrait("smile") }),
      el("div", {}, el("b", {}, "澪寄来的晨间消息"), el("div", { class: "small" }, greeting + "下午三点，老地方「花」见！"))),
      prompt("おはよう！今日は一人で大丈夫？", "早上好！今天一个人没问题吗？"),
      el("div", { class: "shop-grid" }, [
        ["solo", "はい、大丈夫です。", "自己试试"], ["guide", "ちょっと心配です。", "默认展开提示"],
      ].map(([key, jp, desc]) => el("button", { onclick: () => setMode(key) }, ja(jp), el("small", {}, desc)))),
      el("div", { class: "small dim" }, "今天有 " + yen(budget) + " 模拟预算，途中随时可以切换提示。"), status);
  }

  function product(k, active, click, label = "") {
    const [word, zh, price] = menu[k];
    const tile = el(click ? "button" : "div", { class: "shop-item", "aria-pressed": click ? String(active) : null,
      onclick: () => { if (!busy) click?.(); } },
      picture(k), ja(word), el("small", {}, label || zh + "　" + (price ? yen(price) : "免费")));
    return tile;
  }

  function start() {
    header();
    if (trip.orders[id]) receipt();
    else edit();
  }
  function edit() {
    status.textContent = "";
    body.querySelector(".shop-lead").hidden = false;
    const current = trip.orders[id];
    const [a, b] = current?.split(".") ?? [];
    draft = { bread: current === "bread" ? 2 : current ? 1 : 0, cake: current === "cake" ? 2 : current ? 1 : 0,
      main: a, drink: b, first: null };
    renderMenu();
  }
  function renderMenu() {
    area.replaceChildren();
    status.textContent = "";
    const items = keys.split(" ");
    const grid = () => el("div", { class: "shop-grid" });
    const products = grid();
    let choice;
    if (id === "u026") { assemble(); return; }
    const second = id === "u025" && draft.first;
    area.append(prompt(second ? "飲み物の中で何が一番好きですか。" : question, second ? "饮料里最喜欢哪一种？" : translation), products);
    if (id === "u021") {
      for (const k of items) {
        const tile = product(k, false, null);
        const step = n => {
          const btn = control(n > 0 ? "＋" : "−", () => { draft[k] += n; renderMenu(); }, "shop-step");
          btn.setAttribute("aria-label", (n > 0 ? "增加" : "减少") + menu[k][1]);
          btn.disabled = draft[k] + n < 0 || draft[k] + n > 2;
          return btn;
        };
        tile.append(el("div", { class: "shop-count" }, step(-1), el("b", {}, String(draft[k])), step(1)));
        products.append(tile);
      }
      if (draft.bread + draft.cake === 3) choice = draft.bread === 2 ? "bread" : "cake";
    } else if (id === "u022") {
      for (const [i, k] of items.entries()) {
        const slot = i < 2 ? "main" : "drink";
        products.append(product(k, draft[slot] === k, () => { draft[slot] = k; renderMenu(); }));
      }
      if (draft.main && draft.drink) choice = draft.main + "." + draft.drink;
    } else if (id === "u025") {
      if (second) {
        products.classList.add("drinks");
        area.insertBefore(el("div", { class: "small" }, "第一轮选了", ja(menu[draft.first][0]), "。现在可以改选。"), products);
      }
      for (const k of second ? items : items.slice(0, 2)) {
        products.append(product(k, false, () => {
          if (second) confirmLine(draft.first + "." + k);
          else { draft.first = k; renderMenu(); }
        }));
      }
      if (second) area.append(control("重选第一杯", edit));
      area.append(hint(second ? "这次从三款饮料中选，用「一番」说最喜欢哪杯。" : "先回答「どちら」，这一步不会扣款。"));
      return;
    } else {
      for (const k of items) products.append(product(k, false, () => {
        if (k === "apple") { status.textContent = "苹果一个 100 日元。再比一比，哪种少花 20 日元？"; return; }
        confirmLine(k);
      }));
      area.append(hint(id === "u023" ? "先选喜欢的。「あまり」和否定搭配，语气更委婉。" : "两张价签都是一个的价格。选价格低的水果。"));
      return;
    }
    const line = order(id, choice);
    const total = id === "u021" ? draft.bread * Number(menu.bread[2]) + draft.cake * Number(menu.cake[2])
      : [draft.main, draft.drink].reduce((n, key) => n + Number(menu[key]?.[2] ?? 0), 0);
    const next = primary("用日语点单 →", () => confirmLine(choice));
    next.disabled = !line;
    area.append(el("div", { class: "shop-pay" }, el("b", {}, "小计 " + yen(total)), next),
      hint(id === "u021" ? "每样至少一个，总共三个。一つ（ひとつ）是一个，二つ（ふたつ）是两个。" : "主食和饮料各选一种。水免费。"));
  }

  function commit(choice) {
    save({ id, choice }, start);
  }
  function confirmLine(choice) {
    const item = order(id, choice);
    const prev = order(id, trip.orders[id]);
    const due = item.cost - (prev?.cost ?? 0);
    const balance = ledger(trip.orders).balance;
    const message = due > 0 ? "确认后扣 " + yen(due) : due < 0 ? "确认后退 " + yen(-due) : "不扣款";
    status.textContent = "";
    area.replaceChildren(el("b", {}, item.label + "　" + yen(item.cost)),
      el("div", { class: "small" }, message + " · 先说一遍，再选一句确认。"));
    if (balance < due) {
      status.textContent = "还差 " + yen(due - balance) + "。换个选项，或打开手账调整之前的订单。";
    } else {
      const lines = [item.line, item.wrong];
      if ((Number(id.slice(1)) + choice.length) % 2) lines.reverse();
      for (const sentence of lines) {
        const btn = control(ja(sentence), () => {
          if (sentence === item.line) commit(choice);
          else {
            btn.classList.add("shop-retry");
            status.textContent = item.hint + " 再选一次，没有扣款。";
          }
        }, "shop-answer");
        area.append(btn);
      }
    }
    area.append(hint(item.hint), back());
  }

  function assemble() {
    const source = trip.orders.u021 ? "split" : "sample";
    const used = [];
    const bench = el("div", { class: "shop-chips" });
    const line = el("div", { class: "shop-line", "aria-live": "polite" });
    const check = primary("请店员照做", () => {
      if (used.join("") === pieces.join("")) commit(source);
      else status.textContent = "店员还没动刀。" + order(id, source).hint;
    });
    const undo = control("退回一块", () => { used.pop(); redraw(); });
    const redraw = () => {
      status.textContent = "";
      check.disabled = used.length !== pieces.length;
      undo.disabled = !used.length;
      line.replaceChildren(used.length ? ja(used.join("")) : "按顺序点词块，拼出你的请求。");
      bench.replaceChildren(...[3, 1, 4, 0, 2].map(i => {
        const btn = control(ja(pieces[i]), () => { used.push(pieces[i]); redraw(); }, "shop-chip");
        btn.disabled = used.includes(pieces[i]);
        return btn;
      }));
    };
    redraw();
    area.append(el("div", { class: "shop-plate" }, picture("cake"),
      el("div", {}, source === "split" ? (trip.orders.u026 === "split" ? "重练 · 不再扣除蛋糕" : "背包 · 蛋糕 ×1") : "店内试吃 · 免费", prompt(question, translation))),
      line, bench, el("div", { class: "shop-pay" }, undo, check), hint(order(id, source).hint));
    if (source === "sample") area.append(link("u021", "去面包店买一块自己的蛋糕"));
  }

  function receipt() {
    status.textContent = "";
    const { orders } = trip;
    const item = order(id, orders[id]);
    const { receipts, balance, bag } = ledger(orders);
    body.querySelector(".shop-lead").hidden = true;
    const retry = control(id !== "u026" ? "修改选择" :
      orders.u021 && orders.u026 === "sample" ? "换成背包里的蛋糕" : "再练一次", edit);
    area.replaceChildren(el("div", { class: "shop-receipt" },
      el("div", { class: "shop-pay" }, el("b", {}, item.label), el("b", {}, yen(item.cost))),
      id === "u026" ? picture("split") : null,
      el("div", {}, "我　", voice(item.line)), el("div", {}, id === "u025" ? "澪　" : "店员　", voice(item.reply)),
      el("div", { class: "small" }, id === "u021" && orders.u026 === "split"
        ? "你和澪已经分了一块蛋糕，背包里只保留剩下的点心。" : item.result),
      id === "u026" && bag.orange ? el("div", { class: "small" }, "澪指了指背包里的橘子。「留着明天路上吃吧！」") : null,
      el("div", { class: "shop-total" }, "已记入手账 · " + receipts.length + " / 6　余额 " + yen(balance))),
      el("div", { class: "shop-pay" }, retry, control("查看背包与小票", () => openLedger(card, orders, id))));
    if (id === "u026" && receipts.length === 6) {
      area.append(el("div", { class: "shop-finale" }, el("b", {}, "15:00　澪的留言"),
        voice("今日はありがとう！"), "早上你一个人走进面包店，下午已经能替我们两个人点单了。"));
    }
  }
  if (id === "u021" && !trip.mode) welcome();
  else start();
  return card;
}
