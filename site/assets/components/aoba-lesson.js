import { el } from "../core/dom.js";
import { town, defaults, walks, summer, outing, streetIds, summerIds, outingIds } from "../domain/aoba.js";
import { readTown, saveTown } from "../storage/aoba.js";
import { readJourney } from "../storage/rail.js";
import { townNav } from "../aoba.js";
import { apartment, facade, townMap } from "./aoba-art.js";
import { summerArt } from "./summer-art.js";
import { summerLesson, summerReply } from "./summer-lesson.js";
import { outingArt, postcard } from "./outing-art.js";
import { outingLesson } from "./outing-lesson.js";
import { food } from "./menu-art.js";
import { ja, note, voice, pair, cue, listening, journeyControls } from "./travel-ui.js";

const direction = (first, item, last) => el("div", { class: "aoba-direction" }, first,
  el("b", {}, " → ", item, " → "), last);
const snack = key => el("span", { class: "food-art", html: food(key) });

export async function aobaScene(id, signal) {
  let state;
  try { state = await readTown(); }
  catch { return el("p", { class: "intro" }, "暂时无法打开青叶町记录，仍可以学习下方课程。"); }
  const journey = id === "u047" ? await readJourney().catch(() => null) : null;
  if (signal.aborted) return null;
  const place = town[id];
  const inSummer = Object.hasOwn(summer, id);
  const inOuting = Object.hasOwn(outing, id);
  const group = inOuting ? outingIds : inSummer ? summerIds : streetIds;
  const caption = inOuting ? "夏日远足" : inSummer ? "夏夜茶会" : "青葉町";
  const panel = el("section", { class: "rail aoba-scene" + (inOuting ? " outing-scene" : inSummer ? " summer-scene" : ""), "aria-label": "青叶町 · " + place.place });
  const area = el("div", { class: "rail-area" });
  const status = el("div", { class: "shop-status", role: "status" });
  let layout = {};
  const controls = journeyControls(id, signal, area, status, saved => {
    state = saved;
    receipt();
  }, (id, choice) => saveTown({ id, choice }, layout));
  const { button, primary, retry, show, ask, confirm } = controls;
  const say = key => place.choices[key][1];
  const choose = (right, wrong, reason, next, reverse = false) =>
    ask(reverse ? [wrong, right] : [right, wrong], right, reason, next);
  const reset = () => button("重新选择", begin);

  function gift() {
    const give = key => {
      const label = key === "watch" ? "手表" : "书";
      const fromBrother = () => show(direction("弟弟", "去年的酒", "我"),
        note("换到去年的生日。弟弟送了你一瓶酒，先以弟弟为主语。"),
        choose("{弟|おとうと}がお{酒|さけ}をくれました。", "{弟|おとうと}がお{酒|さけ}をもらいました。",
          "「弟がもらいました」表示弟弟收到了礼物。这里是弟弟送给你。", receive));
      const receive = () => show(direction("弟弟", "同一瓶酒", "我"),
        note("同一件事，把主语换成「我」，礼物从谁那里来？"),
        choose("{私|わたし}は{弟|おとうと}からお{酒|さけ}をもらいました。", "{私|わたし}は{弟|おとうと}にお{酒|さけ}をあげました。",
          "「から」指来源。弟弟是送礼人，我是收礼人。", cook, true));
      const cook = () => show(voice(say(key)), note("礼签写好了。除了送" + label + "，今年还要帮弟弟做顿饭。"),
        choose("{料理|りょうり}も{作|つく}ってあげます。", "{料理|りょうり}も{作|つく}ってもらいます。",
          "这次由你下厨。请别人做才用「てもらう」。", () => confirm(key)), reset());
      show(direction("我", label, "弟弟"), cue("{弟|おとうと}さんに{何|なに}をあげますか。", "你要送弟弟什么？"),
        choose(say(key), say(key).replace("あげます", "もらいます"), "礼物从你手里送出去，用「あげます」。", fromBrother, true), reset());
    };
    show(facade(id), note("下周就搬到青叶町了，弟弟的生日就快到了。选一件礼物，给澪讲讲你们怎样互送礼物。"),
      pair(button(ja("{時計|とけい} · 手表"), () => give("watch")), button(ja("{本|ほん} · 书"), () => give("book"))));
  }

  function move() {
    layout = {};
    const arrange = side => {
      layout = { desk: side };
      show(apartment({ ...state.room, ...layout }, state.visits), note("窗前留条过道，书桌和书架分放两边。点选位置预览，完成对话后保存。"),
        pair(...["left", "right"].map(value => {
          const btn = button(value === "left" ? "书桌靠左" : "书桌靠右", () => arrange(value));
          btn.setAttribute("aria-pressed", String(value === side));
          return btn;
        })), primary("请人帮忙搬家具", help));
    };
    const help = () => show(facade(id), cue("{大|おお}きい{家具|かぐ}はどうしますか。", "大件家具怎么搬？"),
      note("你打算请谁开车？"), pair(button("爸爸", () => drive("father")), button("朋友", () => drive("friend"))));
    const drive = key => show(direction(key === "father" ? "爸爸" : "朋友", "开车帮忙", "我"),
      note("搬完了。以自己为主语，向澪说明你请谁开了车。"),
      choose(say(key), say(key).replace("もらいました", "あげました"), "谁帮你开车，就在谁后面加「に」。接受帮助用「てもらいました」。", () => confirm(key), true), reset());
    show(facade(id), listening("{新|あたら}しい{部屋|へや}、もう{決|き}まりましたか。", "新房间已经定下来了吗？", "澪的留言"),
      note("钥匙到手了。告诉澪，朋友帮你一起找了房。"),
      choose("{友達|ともだち}がいっしょに{探|さが}してくれました。", "{友達|ともだち}にいっしょに{探|さが}してあげました。",
        "朋友帮你找房，用「友達が〜てくれました」。另一句表示你帮朋友。", () => arrange(state.room.desk ?? defaults.desk)));
  }

  function errands() {
    const buy = key => show(direction("面包店", key === "bread" ? "面包" : "蛋糕", "公寓"), snack(key),
      note("回想出门前站在家里的约定。告诉弟弟你会买了带回来。"),
      choose(say(key), say(key).replace("きます", "いきます"), "说话地点在家。从店里买完再回到家，用「買ってきます」。", () => confirm(key)), reset());
    const bakery = () => show(facade(id), note("车站的事办完了。路过「麦の香」，选一样带回公寓的点心。"),
      pair(button([snack("bread"), ja("パン")], () => buy("bread")), button([snack("cake"), ja("ケーキ")], () => buy("cake"))));
    show(apartment(state.room, state.visits), direction("公寓", "带伞出门", "车站"),
      cue("{雨|あめ}が{降|ふ}りそうですね。{傘|かさ}を{持|も}っていきますか。", "好像快下雨了，要带伞出门吗？", "弟弟"),
      choose("{駅|えき}まで{傘|かさ}を{持|も}っていきます。", "{駅|えき}まで{傘|かさ}を{持|も}ってきます。",
        "你正站在公寓门口，带伞离开这里，用「持っていく」。", bakery, true));
  }

  function travel() {
    const plan = key => {
      const hotel = key === "hotel";
      const booking = () => el("div", { class: "rail-ticket" }, el("b", {}, hotel ? "駅前ホテル" : "青葉 → 海岸"), "予約済");
      const forgot = () => show(booking(),
        listening("カメラを{家|いえ}に{忘|わす}れてしまいました。", "我把相机忘在家里了。", "旅伴的消息"),
        note("旅伴为什么有点懊恼？"),
        pair(button("忘了带相机", solve), button("订错了酒店", () => retry("听「カメラ」后面的动作。「忘れてしまいました」表示懊恼地说忘带了。"))));
      const solve = () => show(booking(), note("给旅伴回一句，提议到站后借台相机。"),
        choose("{着|つ}いてからカメラを{借|か}りましょう。", "カメラを{忘|わす}れてしまいました。", "另一句复述了忘带相机。「借りましょう」才是在提议借一台。", () => confirm(key)), reset());
      show(booking(), note("给旅伴留言，说明这件事是你为了周末出游提前办好的。"),
        choose(say(key), say(key).replace("ておきました", "てしまいました"), "「ておく」强调预先准备。这里需要说出提前办妥的意思。", forgot, hotel), reset());
    };
    show(facade(id), note("澪约你周末去海边。分头准备，你负责提前办好哪件事？"),
      pair(button("预订车站旁的酒店", () => plan("hotel")), button("买好车票", () => plan("ticket"))));
  }

  function essay() {
    const pastry = state.visits.u044 === "cake" ? "ケーキ" : "パン";
    const paper = correct => el("div", { class: "aoba-paper" },
      el("b", {}, "私の町"), el("p", {}, ja("パン{屋|や}で" + pastry + "を")),
      correct ? ja("{買|か}ってきました。") : el("del", {}, ja("{買|か}っていきました。")),
      el("small", {}, correct ? "先生　○　よくできました。" : "先生　家に帰りましたね。"));
    const thanks = key => show(paper(true), note(key === "teacher" ? "和同学聊起这次批改。以老师为主语，用敬语感谢老师。" : "向同学说明自己得到了老师的帮助。以自己为主语，谦逊地表达感谢。"),
      choose(say(key), key === "teacher" ? "{先生|せんせい}が{作文|さくぶん}を{読|よ}んでいただきました。" :
        "{先生|せんせい}に{作文|さくぶん}を{読|よ}んでくださいました。", "「先生が」对应「くださる」，「先生に」对应「いただく」。", () => confirm(key), key === "student"), reset());
    const viewpoint = () => show(paper(true), note("批注改好了。换个角度告诉同学，老师帮你读了作文。"),
      pair(button("从老师的动作说", () => thanks("teacher")), button("从自己受助说", () => thanks("student"))));
    const edit = () => show(paper(false), note("站在家里写下买完点心回来的经历。选一句替换划掉的地方。"),
      choose("{買|か}ってきました。", "{買|か}っていきました。", "点心从店里带回家。以家为起点和终点，用「てきました」。", viewpoint));
    show(paper(false), note("老师在《我的街区》里圈出了方向问题。告诉同学你准备试着再写一次。"),
      choose("もう{一度|いちど}{書|か}いてみます。", "もう{一度|いちど}{書|か}いてもらいます。", "「てもらう」是请别人写。「てみる」表示自己试一试。", edit, true));
  }

  function guide() {
    const route = key => {
      const stops = walks[key];
      const step = index => {
        const pick = target => {
          if (target === "u047" && index === 1) { retry("你们已经在青叶站了。听听要先经过哪里。"); return; }
          if (target !== stops[index]) {
            retry(index === 1 ? "这里是" + town[target].place + "。听清「前を通って」前面的地点，还可以看日文。" :
              "已经到了" + town[stops[1]].place + "，下一站是「家」。点地图上的公寓。");
            return;
          }
          if (index === 1) step(2);
          else arrive();
        };
        show(townMap(state.visits, { path: stops.slice(0, index), onPick: pick }),
          listening(say(key), place.choices[key][2], "带路提示"),
          note(index === 1 ? "你们在 1 号标记处。按语音在地图上点出途经地点。" : "在地图上选择最后一站，带澪回家。"),
          button("换条路线", decide));
      };
      const arrive = () => show(townMap(state.visits, { path: stops }),
        note("到家了。告诉澪，走错路的时候可以问站员。"),
        choose("{道|みち}を{間違|まちが}えたとき、{駅員|えきいん}さんに{聞|き}きます。", "{道|みち}を{間違|まちが}える{前|まえ}に、{駅員|えきいん}さんに{聞|き}きます。",
          "「前に」是事前，「間違えたとき」才是已经走错路的时候。", () => confirm(key)));
      step(1);
    };
    const decide = () => show(facade(id), note("拿好地图。你来带路，想让澪先看看哪一处？"),
      pair(button("路过面包店", () => route("bakery")), button("路过语言学校", () => route("school"))));
    show(facade(id), cue("{町|まち}の{地図|ちず}はどこですか。", "街区地图在哪里？"),
      note((journey?.u041 ? "退房那天，澪说过「下次，换你带我逛吧」。今天她来赴约了。" : "澪来青叶町看你。") +
        "站员事先在出口前摆好了地图，现在还放在那里。"),
      choose("{出口|でぐち}の{前|まえ}に{地図|ちず}が{置|お}いてあります。", "これから{出口|でぐち}の{前|まえ}に{地図|ちず}を{置|お}きます。",
        "不是现在才去摆地图。「置いてあります」表示事先放好了，现在仍在。", decide, true));
  }

  const begin = inOuting ? outingLesson(id, state.visits, controls)
    : inSummer ? summerLesson(id, state.visits, controls)
    : { u042: gift, u043: move, u044: errands, u045: travel, u046: essay, u047: guide }[id];
  function receipt() {
    const key = state.visits[id];
    const [label, jp, zh] = place.choices[key];
    const next = group[group.indexOf(id) + 1];
    const picture = id === "u057" ? postcard(state.visits)
      : inOuting ? outingArt(id, key)
      : inSummer ? summerArt(id, state.visits, key, id === "u050" ? 1 : 0)
      : id === "u047" ? townMap(state.visits, { path: walks[key] }) : ["u043", "u044"].includes(id) ? apartment(state.room, state.visits) : facade(id);
    show(picture, id === "u057" ? el("div", { class: "rail-record" }, "已寄出 · " + label,
      el("a", { href: "#/aoba/home" }, "回公寓看留存的明信片 →")) :
      el("div", { class: "rail-record" }, el("b", {}, "已收进公寓 · " + label), voice(jp),
      el("details", { class: "small" }, el("summary", {}, "看译文"), zh)),
      inSummer ? summerReply(id, key) : id === "u047" ? cue("{今度|こんど}はあなたが{案内|あんない}してくれましたね。ありがとう！", "这次真的换你带路了，谢谢！") : null,
      note("下面是课文示范。完成本课后，才能把新词加入复习。"),
      pair(button("再练一次", begin), el("a", { class: "btn", href: next ? "#/unit/" + next : inOuting ? "#/challenge/c05" : "#/aoba/home" },
        next ? "下一站 · " + town[next].place + " →" : inOuting ? "挑战「縁」印 →" : inSummer ? "回公寓看纪念照 →" : "请澪进门 →")));
  }
  panel.append(el("div", { class: "rail-head" }, el("div", {}, el("small", {}, caption + "　／　" + place.jp),
    el("h3", {}, place.place)), el("b", { class: "aoba-num" }, id.slice(1))),
    el("div", { class: "rail-body" }, area, status), townNav());
  if (state.visits[id]) receipt();
  else begin();
  return panel;
}
