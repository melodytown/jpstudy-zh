import { el } from "../core/dom.js";
import { readJourney } from "../storage/rail.js";
import { boarding, fare, stops } from "../domain/rail.js";
import { terminal, plaza, network, room } from "./rail-art.js";
import { ja, picture, note, pair, voice, face, cue, listening, journeyControls } from "./travel-ui.js";

const stopIds = Object.keys(stops);

function ticket() {
  return el("div", { class: "rail-ticket" },
    el("div", {}, el("small", {}, "普通乗車券　中央経由"), el("b", {}, "空港　→　青葉")),
    el("strong", {}, "¥" + fare));
}

export async function railScene(id, signal) {
  let entries;
  try { entries = await readJourney(); }
  catch { return el("p", { class: "intro" }, "暂时无法读取行程，仍可学习下面的对话。"); }
  if (signal?.aborted) return null;
  const stop = stops[id];
  const card = el("section", { class: "rail", "aria-label": "第三天 · " + stop.title });
  const area = el("div", { class: "rail-area" });
  const status = el("div", { class: "shop-status", role: "status" });
  const book = el("details", { class: "rail-journal" });
  const { button, primary, retry, show, ask, confirm } = journeyControls(id, signal, area, status, saved => {
    entries = saved;
    journal();
    receipt();
  });
  function journal() {
    const saved = stopIds.filter(key => entries[key]);
    book.replaceChildren(el("summary", {}, "第三天手账　" + saved.length + " / 4 站"));
    if (!saved.length) book.append(note("用日语完成一站就会留下记录。可单独练习任一站。"));
    for (const key of saved) {
      const item = stops[key].choices[entries[key]];
      book.append(el("article", {}, el("a", { href: "#/unit/" + key },
        stops[key].time + "　" + item.label + (id === key ? " · 当前" : " ↗")),
      key === "u034" ? ticket() : null, voice(item.line)));
    }
    const missing = stopIds.find(key => !entries[key]);
    if (missing && missing !== id) book.append(el("a", { href: "#/unit/" + missing }, "去" + stops[missing].title + " →"));
  }
  function airport() {
    const route = () => show(picture(terminal), note("到机场站有两种走法。选好路线，想象自己刚到站，再回复澪。"),
      pair(button(["① 接驳车", el("small", {}, "バス · 5 分钟")], () => report("bus")),
        button(["② 步行通道", el("small", {}, "駅へ · 12 分钟")], () => report("walk"))));
    const report = way => {
      const bus = way === "bus";
      const answers = ["はい、{乗|の}りました。", "いいえ、{乗|の}りませんでした。"];
      show(note(bus ? "接驳车刚在机场站停下。" : "你沿着步行通道走到了机场站。"),
        cue("バスに{乗|の}りましたか。", "你坐接驳车了吗？"),
        ask(answers, answers[bus ? 0 : 1], bus ? "刚才坐了车，用「ました」说做过的事。" : "你走过来的。没坐车要用过去否定「ませんでした」。", () => confirm(way)),
        button("重选路线", route));
    };
    show(picture(terminal), note("飞机刚落地。澪发来两条消息，先告诉她你已经到了。"),
      cue("もう{空港|くうこう}に{着|つ}きましたか。", "已经到机场了吗？"),
      ask(["まだ{着|つ}いていません。", "はい、やっと{着|つ}きました。"], "はい、やっと{着|つ}きました。",
        "你已到达。「着きました」表示已经到了，「まだ着いていません」表示还没到。", route));
  }

  function phone() {
    const where = entries.u032 === "bus" ? "接驳车把你送到了站前广场。"
      : entries.u032 === "walk" ? "走出步行通道，就是站前广场。" : "你刚到机场站。";
    const locate = () => show(picture(plaza), listening("もしもし、{今|いま}どこですか。", "喂，现在在哪儿？", "澪的电话"),
      note("选个地方独自等车，再接着说。"),
      pair(button("A · 车站前", () => answer("station")), button("B · 店门口", () => answer("shop"))));
    const answer = place => {
      const station = place === "station";
      const start = station ? "{駅|えき}の{前|まえ}で" : "{店|みせ}の{前|まえ}で";
      const present = start + "{待|ま}っています。";
      const positions = ["{駅|えき}の{前|まえ}で{待|ま}っています。", "{店|みせ}の{前|まえ}で{待|ま}っています。", start + "{待|ま}ちました。"];
      show(picture(plaza), note(station ? "你正站在 A 处的钟下等车。" : "你正在 B 处的小店门口等车。"),
        ask(positions, present, "先看地点，駅是车站，店是商店。正在等用「待っています」，「待ちました」只说等过。", () => {
          const alone = "はい、{一人|ひとり}で{待|ま}っています。";
          show(voice(present), cue("{一人|ひとり}ですか。", "你是一个人吗？"),
            ask(["いいえ、{二人|ふたり}です。", alone], alone, "你独自等车。「一人で」表示一个人。", () => confirm(place)));
        }), button("换个位置", locate));
    };
    show(picture(plaza), note(where + "手机响了，是澪。"),
      el("div", { class: "rail-call" }, face(), el("b", {}, "澪 · 来电"), primary("接听", locate)));
  }

  function railway() {
    const start = entries.u033 === "station" ? "从钟下走进车站。" : entries.u033 === "shop" ? "从店门口走向车站。" : "";
    const machine = () => show(picture(network(0)), note("售票机 · 看图上青葉站的价格，选择从空港出发的全程票。"),
      pair(button("¥240", () => retry("这张票只能到中央。沿 B 线找到青葉站的全程票价。")), button("¥" + fare, arrange)),
      button("重选目的地", railway));
    const arrange = () => {
      const used = [];
      const redraw = () => {
        const send = primary("确认上车", () => {
          if (used.join("") === boarding.join("")) transfer();
          else retry("先放「電車に乗る」，接「前に」，后面才是买票。可撤回词块重排。");
        });
        send.disabled = used.length !== boarding.length;
        const undo = button("退回一块", () => { used.pop(); redraw(); });
        undo.disabled = !used.length;
        show(ticket(), note("车票到手了。用词块说清“上电车前先买票”。"),
          el("div", { class: "shop-line", "aria-live": "polite" }, used.length ? ja(used.join("")) : "按顺序点下方词块"),
          el("div", { class: "shop-chips" }, [3, 1, 4, 2, 0].map(i => {
            const part = boarding[i];
            const chip = button(ja(part), () => { used.push(part); redraw(); }, "shop-chip");
            chip.disabled = used.includes(part);
            return chip;
          })), pair(undo, send));
      };
      redraw();
    };
    const transfer = () => show(picture(network(1)),
      listening("まもなく{中央|ちゅうおう}です。{青葉|あおば}へは、ここで{乗|の}り{換|か}えてください。", "马上到中央站。去青叶请在这里换乘。", "车内广播"),
      note("列车停靠中央站。接下来怎么走？"),
      pair(button("A · 继续坐到港", () => retry("A 线的终点是港。看青葉站旁边的线路字母，在中央换车。")), button("B · 换乘去青叶", () => exit(false))));
    const exit = lost => show(picture(network(2)), lost
      ? cue("ホテルは{西|にし}の{出口|でぐち}です。", "去酒店请走西出口。", "站员")
      : listening("{電車|でんしゃ}を{降|お}りてから、{西|にし}の{出口|でぐち}から{歩|ある}いてください。", "下车后，请从西出口步行前往。", "旅馆留言"),
      lost ? note("东口是公交站。站员给你指了另一边，再试一次。") : note("到青叶站了。听完留言，选择出口。"),
      pair(button(ja("← {西|にし}{出口|でぐち}"), explain), button(ja("{東|ひがし}{出口|でぐち} →"), askStaff)));
    const askStaff = () => {
      const question = "すみません。ホテルはどちらですか。";
      show(note("东口外只有公交站。向站员问问旅馆在哪边。"),
        ask([question, "すみません。バスはいくらですか。"], question,
          "「いくら」问价钱。想问方向，可以用「どちら」。", () => exit(true)));
    };
    const explain = () => {
      const answer = stop.choices.west.line;
      show(note("西口外就是旅馆。告诉澪，先下车，再从西出口步行。"),
        ask(["{電車|でんしゃ}を{降|お}りる{前|まえ}に、{西|にし}の{出口|でぐち}から{歩|ある}きます。", answer],
          answer, "「降りる前に」是下车前。先下车，再走路，用「降りてから」。", () => confirm("west")));
    };
    show(picture(network(0)), note(start + "旅馆在青叶站附近。看线路图，先在售票机上选终点。"),
      pair(button(ja("{中央|ちゅうおう}"), () => retry("中央是换乘站，车票要买到旅馆所在的青叶站。")), button(ja("{青葉|あおば}"), machine)),
      note("模拟线路与票价 · 不扣商店街余额"));
  }

  function hotel() {
    const arrive = "うん、{着|つ}いたよ。";
    const unpack = () => show(picture(room(false)), note("前台交给你一张房卡。先用它打开对应的房间。"),
      el("div", { class: "rail-key" }, "青葉ホテル", el("b", {}, "305")),
      pair(button("305 室", () => show(picture(room(false)), note("房门开了，窗边是空着的行李架。"),
        primary(ja("{荷物|にもつ}を{置|お}く"), plan))), button("503 室", () => retry("房卡上是 305，再核对一下房间号。"))));
    const plan = () => show(picture(room(true)), cue("{荷物|にもつ}を{置|お}いた{後|あと}で、{食事|しょくじ}に{行|い}きますか。", "放好行李之后去吃饭吗？"),
      pair(button("有点累，先休息", () => decide("rest")), button("肚子饿了，去吃饭", () => decide("dinner"))));
    const decide = choice => {
      const action = choice === "rest" ? "睡一会儿" : "去吃饭";
      const answer = stop.choices[choice].line;
      const before = answer.replace("{置|お}いた{後|あと}で", "{置|お}く{前|まえ}に");
      show(picture(room(true)), note("告诉澪，放好行李之后再" + action + "。"),
        ask(choice === "rest" ? [before, answer] : [answer, before], answer,
          "行李已经放下了。「置く前に」是放之前，「置いた後で」才是放好以后。", () => confirm(choice)), button("换个安排", plan));
    };
    show(picture(room(false)), note((entries.u034 ? "从青叶站西口走了几分钟，" : "") + "你到了旅馆前台。先给澪报个平安。"),
      cue("もうホテルに{着|つ}いた？", "已经到旅馆了吗？"),
      ask([arrive, "まだ{着|つ}いていません。"], arrive, "已经到了。和朋友聊天可以把「着きました」说成「着いた」。", unpack));
  }

  const begin = { u032: airport, u033: phone, u034: railway, u035: hotel }[id];
  function receipt() {
    const choice = entries[id];
    const item = stop.choices[choice];
    const replies = {
      u032: ["あとで{電話|でんわ}するね。", "一会儿给你打电话。"],
      u033: ["{次|つぎ}は{電車|でんしゃ}だね。", "接下来要坐电车了吧。"],
      u034: ["ホテルはもうすぐだね。", "快到旅馆了呀。"],
      u035: choice === "rest" ? ["ゆっくり{休|やす}んでね。", "好好休息吧。"] : ["いってらっしゃい！", "路上小心！"],
    };
    const [jp, zh] = replies[id];
    const next = { u032: "u033", u033: "u034", u034: "u035", u035: "u036" }[id];
    const sample = { bus: "课文里的旅人选择了步行，听听句尾怎么变。", shop: "课文里的碰头地点换到了车站前。", dinner: "课文里的旅人想先休息，听听怎么说原因。" };
    show(id === "u034" ? ticket() : id === "u035" ? picture(room(true)) : null,
      el("div", { class: "rail-record" }, el("b", {}, "已记入手账 · " + item.label), voice(item.line)),
      cue(jp, zh), sample[choice] ? note(sample[choice]) : null,
      pair(button("再练一次", begin), el("a", { class: "btn", href: "#/unit/" + next },
        id === "u035" ? "次日 · 去海边 →" : "下一站 · " + stops[next].title + " →")));
  }

  card.append(el("div", { class: "rail-head" },
    el("div", {}, el("small", {}, "第 3 天　" + stop.time + "　/　" + stop.jp), el("h3", {}, stop.title)),
    el("div", { class: "rail-track", "aria-hidden": "true" }, stopIds.map(key =>
      el("i", { class: key === id ? "here" : "" })))),
    el("div", { class: "rail-body" }, area, status), book);
  journal();
  if (entries[id]) receipt();
  else begin();
  return card;
}
