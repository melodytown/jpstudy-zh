import { el } from "../core/dom.js";
import { detour, detourIds } from "../domain/detour.js";
import { detourArt } from "./detour-art.js";
import { detourLesson } from "./detour-lesson.js";
import { north, northIds, cities, exits, meeting } from "../domain/north.js";
import { readTown, saveTown } from "../storage/aoba.js";
import { townNav } from "../aoba.js";
import { ja, voice, note, pair, cue, listening, journeyControls } from "./travel-ui.js";
import { food } from "./menu-art.js";
import { vista, envelope, ticket, itinerary, dispenser } from "./north-art.js";
import { saki } from "./summer-lesson.js";

const dish = key => el("span", { class: "food-art", html: food(key) });
const tag = text => el("b", { class: "summer-tag" }, text);

export async function northScene(id, signal) {
  let visits;
  try { ({ visits } = await readTown()); }
  catch { return note("暂时无法读取旅行票，仍可以学习下方课程。"); }
  if (signal.aborted) return null;
  const continuation = Object.hasOwn(detour, id);
  const place = north[id] ?? detour[id];
  const area = el("div", { class: "rail-area" });
  const status = el("div", { class: "shop-status", role: "status" });
  const controls = journeyControls(id, signal, area, status, saved => {
    visits = saved.visits;
    receipt();
  }, (id, choice) => saveTown({ id, choice }));
  const { button, show, retry, ask, confirm } = controls;
  const choose = (right, wrong, reason, next, reverse = false) =>
    ask(reverse ? [wrong, right] : [right, wrong], right, reason, next);
  const say = key => place.choices[key][1];
  const reset = () => button("重新选择", begin);
  const city = cities[visits.u058] || "北海道";

  function plan() {
    const select = key => {
      const calendar = () => show(vista(key, true), tag("出发行程　／　" + cities[key] + "　来週・土曜日"),
        note("车票已经订好。按票面向澪确认出发日。"),
        choose("{来週|らいしゅう}の{土曜日|どようび}に{出発|しゅっぱつ}する{予定|よてい}です。",
          "{来週|らいしゅう}の{日曜日|にちようび}に{出発|しゅっぱつ}する{予定|よてい}です。",
          "「土曜日」是周六，「日曜日」是周日。", () => confirm(key)), reset());
      const intent = () => show(vista(key), note("票还没订。先告诉澪自己想去哪里，用「つもり」说出打算。"),
        choose(say(key), say(key).replace("くつもりです", "きました"),
          "「行きました」说已经去过。「行くつもりです」才是现在的打算。", calendar, true), reset());
      show(vista(key), voice(key === "sapporo" ? "{札幌|さっぽろ}" : "{小樽|おたる}"),
        listening("{今度|こんど}の{休|やす}みはどこへ{行|い}くつもりですか。", "这次放假你打算去哪儿？", "澪的语音"),
        note("澪现在想知道什么？"), pair(button("我的目的地", intent), button("已经定好的出发日", () => retry("「どこへ」问去哪里。「いつ」才问时间。"))), reset());
    };
    const opener = visits.u057 === "mio" ? "澪收到了湖边的明信片。她回信说，下一次换她在北海道带路。"
      : visits.u057 === "saki" ? "咲带着你寄的明信片来敲门，约你一起去北海道找澪。" : "澪在北海道等你和咲。下一次，换她给你们带路。";
    show(vista(null, true), voice("{北海道|ほっかいどう}"), note(opener + "翻开手册，选一处想看的风景。"),
      pair(button(ja("{札幌|さっぽろ} · 钟楼"), () => select("sapporo")), button(ja("{小樽|おたる} · 运河"), () => select("otaru"))));
  }

  function sign() {
    const read = key => {
      const board = () => show(tag(city + " · 会合卡"), listening(key === "north"
        ? "{北口|きたぐち}で{会|あ}いましょう。" : "{東口|ひがしぐち}で{会|あ}いましょう。",
        "在" + exits[key] + "碰面吧。", "澪确认出口"),
        note("听完后，在示意牌上点出约定的出口。"),
        el("div", { class: "north-signs" }, ["north", "east"].map((side, i) =>
          button(["← 北口","東口 →"][i], () => side === key ? confirm(key) :
            retry("「きたぐち」是北口，「ひがしぐち」是东口。可以再听一次。")))), reset());
      show(tag("駅員　／　どこへ行きますか。"), note("买票时站员问了你的目的地。向咲转述，注意是谁问谁。"),
        choose("{駅員|えきいん}さんに{行|い}き{先|さき}を{聞|き}かれました。", "{駅員|えきいん}さんに{行|い}き{先|さき}を{聞|き}きました。",
          "「聞きました」是我问站员。「聞かれました」是站员问我。", board, true), reset());
    };
    const exit = () => show(vista(visits.u058), note("给澪发张会合卡。先选一个出口，再听她复述。"),
      pair(button(ja("{北口|きたぐち}"), () => read("north")), button(ja("{東口|ひがしぐち}"), () => read("east"))));
    show(tag(city + "　／　北口　・　東口"), saki("このカードの{漢字|かんじ}、{読|よ}めますか。", "卡上的汉字你能读吗？"),
      note("出发前，咲把两张会合卡递给你。告诉她你能读懂简单的汉字。"),
      choose("{簡単|かんたん}な{漢字|かんじ}なら{読|よ}めます。", "{簡単|かんたん}な{漢字|かんじ}を{読|よ}みました。",
        "「読みました」只说读过。「読めます」说的是能力。", exit));
  }

  function pack() {
    const label = key => {
      const mark = () => show(envelope(key, false), tag("会合地点 · " + meeting(visits)),
        listening("{封筒|ふうとう}に「{切符|きっぷ}」と{書|か}いてください。", "请在信封上写“车票”。", "咲让你写的标签"),
        pair(button(ja("{地図|ちず}"), () => retry("「ちず」是地图。听清「と書いてください」前面的词。")),
          button(ja("{切符|きっぷ}"), () => show(envelope(key, true), note("两张票都装好了。告诉咲放在哪里。"),
            choose(say(key), say(key === "red" ? "blue" : "red"), "红色是「あかい」，蓝色是「あおい」。",
              () => confirm(key), key === "blue"), reset()))), reset());
      show(envelope(key, false), saki("{小|ちい}さい{字|じ}は{読|よ}みにくいですね。", "小字不太好读呢。"),
        note("用「ば」告诉咲，怎样写才能一眼认出来。"),
        choose("{大|おお}きい{字|じ}で{書|か}けば、すぐ{分|わ}かります。", "{小|ちい}さい{字|じ}で{書|か}けば、すぐ{分|わ}かります。",
          "咲觉得小字难读，换成「大きい字で書けば」。", mark), reset());
    };
    const pick = () => show(tag("切符　× 2　／　" + city), note("给你和咲的车票选个信封。到站时还要从行李中找到它。"),
      pair(button(ja("{赤|あか}い{封筒|ふうとう}"), () => label("red")), button(ja("{青|あお}い{封筒|ふうとう}"), () => label("blue"))));
    show(envelope("plain", false), saki("{週末|しゅうまつ}の{旅行|りょこう}の{準備|じゅんび}、どうしましょうか。", "周末旅行怎么分工准备？"),
      note("主动把准备车票的事揽下来，请咲让你来办。"),
      choose("{切符|きっぷ}は{私|わたし}に{準備|じゅんび}させてください。", "{切符|きっぷ}を{準備|じゅんび}してください。",
        "「準備してください」请对方做。让自己来做，用「私に準備させてください」。", pick, true));
  }

  function call() {
    const lunch = key => show(tag(meeting(visits) + "　／　通话中"),
      cue(key === "fish" ? "{魚|さかな}が{食|た}べたいです。" : "{肉|にく}が{食|た}べたいです。", key === "fish" ? "我想吃鱼。" : "我想吃肉。"),
      note("接着澪的话题，用「なら」推荐刚查到的店。"),
      choose(say(key), say(key).replace("なら", "を{食|た}べたら"),
        "还没吃午饭。「食べたら」说吃了以后。「なら」接住对方的偏好。", () => confirm(key), key === "fish"), reset());
    const menu = () => show(tag(meeting(visits) + "　／　通话中"),
      note("澪想知道附近有什么好吃的。你刚查到了两家店，先问她想吃哪种料理。"),
      pair(button([dish("fish"), "问她想不想吃鱼"], () => lunch("fish")),
        button([dish("meat"), "问她想不想吃肉"], () => lunch("meat"))));
    const phone = () => {
      const exit = visits.u059;
      const where = exit === "north" ? "{北口|きたぐち}" : "{東口|ひがしぐち}";
      const other = exit === "north" ? "{東口|ひがしぐち}" : "{北口|きたぐち}";
      show(vista(visits.u058), tag("已到站　／　" + meeting(visits)),
        cue("もしもし。{今|いま}、どこですか。", "喂，你现在在哪儿？"),
        note(exit ? "电话接通了。对照会合卡，告诉澪你到哪里了。" : "电话接通了。告诉澪你已经到站。"),
        exit ? choose(where + "に{着|つ}きました。", other + "に{着|つ}きました。",
          "会合卡上约的是" + exits[exit] + "。北口读「きたぐち」，东口读「ひがしぐち」。", menu, exit === "east")
          : choose("{駅|えき}に{着|つ}きました。", "まだ{電車|でんしゃ}の{中|なか}です。",
            "列车已到站，用「着きました」告诉澪。", menu));
    };
    const arrive = () => {
      const cover = visits.u060;
      if (!cover) { phone(); return; }
      show(tag("列车到站　／　" + city), note("出站要拿车票。你把两张票放进了哪个信封？"),
        el("details", { class: "small" }, el("summary", {}, "听打包时的留言"), voice(north.u060.choices[cover][1])),
        pair(...["red", "blue"].map(key => button(envelope(key, false, true), () =>
          cover === key ? phone() : retry("这只信封里没有票。可以展开上面的留言确认。")))));
    };
    const reply = () => show(tag("列车上　／　" + meeting(visits)), note("先回复澪的留言，答应一到车站就打电话。"),
      choose("{駅|えき}に{着|つ}いたらすぐ{電話|でんわ}します。", "{駅|えき}に{着|つ}く{前|まえ}に{電話|でんわ}します。",
        "「着く前に」是到站之前。先到站再打电话，用「着いたら」。", arrive, true));
    show(vista(visits.u058, true), tag(meeting(visits) + "　／　尚未到站"),
      listening("{駅|えき}に{着|つ}いたら{電話|でんわ}をくれますか。", "到站后能给我打个电话吗？", "澪的留言"),
      note("列车还在行驶。澪想让你什么时候打电话？"),
      pair(button("现在就打", () => retry("「着いたら」说的是抵达之后，先听完再回复。")), button("到站就打", reply)));
  }

  function water() {
    const pour = key => {
      const hot = key === "tea";
      const result = () => show(el("div", { class: "north-table" },
        visits.u061 ? dish(visits.u061) : null, dish(key)), note(hot ? "茶泡好了。替咲说说，为什么这么高兴？" : "接好凉水了。替澪说说，为什么这么高兴？"),
        choose(say(key), say(key).replace("{飲|の}めて", "{飲|の}めなくて"),
          "「飲めなくて」是喝不到。能喝到想要的饮品，用「飲めて」。", () => confirm(key), hot), reset());
      const use = () => {
        const request = hot
          ? listening("お{湯|ゆ}をお{願|ねが}いします。", "请给我热水。", "咲的请求")
          : listening("{冷|つめ}たい{水|みず}をお{願|ねが}いします。", "请给我凉水。", "澪的请求");
        const press = right => {
          if (right !== hot) { retry(right ? "右边是热水。澪想要「冷たい水」。" : "左边是凉水。泡茶需要「お湯」。"); return; }
          result();
        };
        show(request, dispenser(button("左", () => press(false)), button("右", () => press(true))),
          note(hot ? "咲把茶包放进杯里。按对应按钮接水。" : "澪把空杯子放好了。按对应按钮接水。"), reset());
      };
      const answer = hot ? "{右|みぎ}のボタンを{押|お}すと、お{湯|ゆ}が{出|で}ます。"
        : "{左|ひだり}のボタンを{押|お}すと、{冷|つめ}たい{水|みず}が{出|で}ます。";
      show(tag("左　水　／　右　お湯"), note(hot ? "告诉咲，按右边会自动出热水。" : "告诉澪，按左边会自动出凉水。"),
        choose(answer, answer.replace("{押|お}すと", "{押|お}したいので"),
          "说明机器固定的反应，用「押すと」。「押したいので」是因为想按。", use, !hot), reset());
    };
    const meal = visits.u061 === "fish" ? "鱼料理" : visits.u061 ? "肉料理" : "午餐";
    show(vista(visits.u058), tag(city + "　／　" + meal), note("三个人终于坐到了一起。食堂的饮水机有两个按钮，先帮谁接水？"),
      pair(button("咲想泡热茶", () => pour("tea")), button("澪想喝凉水", () => pour("water"))));
  }

  const begin = continuation ? detourLesson(id, visits, controls) : { u058: plan, u059: sign, u060: pack, u061: call, u062: water }[id];
  function receipt() {
    const [label, jp, zh] = place.choices[visits[id]];
    const ids = [...northIds, ...detourIds];
    const next = ids[ids.indexOf(id) + 1];
    show(continuation ? itinerary(visits, true) : ticket(visits, true), el("div", { class: "rail-record" },
      el("b", {}, "已记入行程 · " + label), voice(jp),
      el("details", { class: "small" }, el("summary", {}, "看译文"), zh)),
      id === "u061" ? cue("じゃあ、{私|わたし}が{予約|よやく}しておきますね。", "那我提前订好位吧。") : null,
      id === "u062" ? saki("みんなで{食|た}べる{昼|ひる}ご{飯|はん}は{最高|さいこう}ですね。", "大家一起吃午饭，真是太棒了。") : null,
      id === "u062" ? el("a", { class: "north-return", href: "#/aoba/home" }, "回公寓看旅行票 →") : null,
      id === "u073" ? cue("また{北海道|ほっかいどう}に{来|き}てくださいね。", "下次再来北海道呀。") : null,
      id === "u073" ? el("a", { class: "small", href: "#/aoba/exhibit" }, "下一篇 · 回青叶町办摄影展 →") : null,
      note("下方还有课文和练习。完成本课后，新词才会加入复习。"),
      pair(button("再练一次", begin), el("a", { class: "btn", href: next ? "#/unit/" + next : "#/challenge/c06" },
        next ? "下一站 · " + (north[next] ?? detour[next]).place + " →" : "挑战「医」印 →")));
  }
  if (visits[id]) receipt();
  else begin();
  return el("section", { class: "rail aoba-scene north-scene", "aria-label": "北海道之约 · " + place.place },
    el("div", { class: "rail-head" }, el("div", {}, el("small", {}, "北海道　／　" + place.jp),
      el("h3", {}, place.place)), el("b", { class: "aoba-num" }, id.slice(1))),
    el("div", { class: "rail-body" }, continuation ? detourArt(id, visits) : null, area, status), townNav(continuation ? "detour" : "north"));
}
