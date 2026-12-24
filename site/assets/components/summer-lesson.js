import { el } from "../core/dom.js";
import { summer } from "../domain/aoba.js";
import { note, pair, cue, listening } from "./travel-ui.js";
import { sakiFace, summerArt } from "./summer-art.js";

export function saki(line, zh) {
  const row = cue(line, zh, "邻居咲 · さき");
  row.prepend(sakiFace());
  return row;
}
const tag = text => el("b", { class: "summer-tag" }, text);
const drinkName = visits => visits.u050 === "tea" ? "冰红茶" : visits.u050 === "coffee" ? "冰咖啡" : "饮料";

export function summerLesson(id, visits, controls) {
  const { button, primary, show, retry, ask, confirm } = controls;
  const art = (key = null, sugar = 0) => summerArt(id, visits, key, sugar);
  const line = key => summer[id].choices[key][1];
  const choose = (right, wrong, why, next, flip = false) =>
    ask(flip ? [wrong, right] : [right, wrong], right, why, next);
  const reset = () => button("重新选择", begin);

  function rain() {
    const hurry = key => show(art(), tag(key === "home" ? "河堤 → 回家取伞" : "河堤 → 会议室"),
      note("要赶在下雨前到达，怎么提议？"),
      choose(line(key), line(key).replace("あいだに", "あいだ"),
        "回到目的地是这段时间内完成的一次动作，用「あいだに」。", () => confirm(key), true), reset());
    const destination = () => show(art(), cue("どこに{戻|もど}りましょうか。", "我们回哪儿去呢？"),
      note("茶会筹备组在等你们。直接回去，还是先绕回公寓拿伞？"),
      pair(button("回会议室", () => hurry("hall")), button("回公寓取伞", () => hurry("home"))));
    const sky = () => show(art(), note("河面上的天色突然暗了下来。把亲眼看到的迹象告诉澪。"),
      choose("{雨|あめ}が{降|ふ}りそうです。", "{雨|あめ}が{降|ふ}るそうです。",
        "「降るそうです」是听说要下雨。看天色判断时，去掉「降ります」的「ます」再加「そう」。", destination));
    show(art(), tag("暑假第一天 ━━━━━ 今天"), cue("{夏休|なつやす}みはどこにいましたか。", "暑假你在哪里？"),
      note("在河堤和澪碰头。告诉她，这个暑假你一直住在青叶町。"),
      choose("{夏休|なつやす}みのあいだ、ずっとこの{町|まち}にいました。", "{夏休|なつやす}みのあいだに、この{町|まち}に{来|き}ました。",
        "「来ました」只说假期里某天来了。强调一直在这里，用「あいだ、ずっと」。", sky, true));
  }

  function door() {
    const knock = key => show(art(), saki("ちょっと{聞|き}いてみましょう。", "我们问问看吧。"),
      note("咲敲了敲门，屋里有人应声。主动提出帮忙。"),
      choose("すみません。{私|わたし}も{手伝|てつだ}いましょうか。", "すみません。{手伝|てつだ}ってください。",
        "「手伝ってください」是请对方帮你。这里由你主动帮忙。", () => confirm(key)), reset());
    const infer = key => show(art(), tag(key === "light" ? "窗户透出暖光" : "门边摆着鞋"),
      note("根据你刚发现的线索，用「みたい」向咲说明新的推测。"),
      choose(line(key), line(key).replace("いるみたい", "いないみたい"),
        "两条线索都提示里面可能有人。「いない」表示没人。", () => knock(key), true), reset());
    const look = () => show(art(), listening("{電気|でんき}がついていますよ。{靴|くつ}もあります。", "灯亮着呢，还有鞋。", "咲的提醒"),
      note("再看一眼门口。挑一条线索，重新判断。"),
      pair(button("看看窗户", () => infer("light")), button("看看门边", () => infer("shoes"))));
    show(art("closed"), tag(visits.u048 === "home" ? "取完伞，回到会议室" : visits.u048 ? "赶在雨前到了" : "茶会筹备日"),
      saki("ドアが{閉|し}まっていますね。", "门关着呢。"),
      note("隔壁的咲也来帮忙了。门一直没开，先说出你的猜测「好像已经没人了」。"),
      choose("もう{誰|だれ}もいないようです。", "もう{誰|だれ}もいません。",
        "关门还不能确定里面没人。「ようです」给判断留有余地。", look));
  }

  function tasting() {
    const recipe = key => {
      const mix = count => {
        const check = () => {
          if (count === 1) { confirm(key); return; }
          retry(count > 1 ? "又甜过头了。听「一つだけ」，去掉多余的糖。" : "咲说「一つだけ」，还需要加一块糖。");
        };
        const cubes = el("div", { class: "summer-sugar" }, button("减一块", () => mix(Math.max(0, count-1))),
          el("strong", { "aria-live": "polite" }, "糖 × " + count), button("加一块", () => mix(Math.min(3, count+1))));
        show(art(key, count), listening("{砂糖|さとう}は{一|ひと}つだけ{入|い}れてください。", "糖只放一块就好。", "咲的配方"),
          note("换一杯重新调。听提示调整方糖数量。"), cubes, primary("请咲试喝", check), reset());
      };
      show(art(key, 3), note("请咲教你这杯" + (key === "tea" ? "红茶" : "咖啡") + "的做法。"),
        choose(line(key), line(key).replace("{作|つく}り", "{作|つく}る"),
          "问做法用「作ります」去掉「ます」再加「方（かた）」。", () => mix(0), true), reset());
    };
    const taste = key => show(art(key, 3), saki("どうですか。", "味道怎么样？"),
      note("一口下去甜得发腻。你刚才一连放了三块糖，解释原因。"),
      choose("{甘|あま}すぎます。{砂糖|さとう}を{入|い}れすぎました。", "{甘|あま}くないです。{砂糖|さとう}を{入|い}れませんでした。",
        "「甘すぎる」说味道太甜，「入れすぎる」说放多了。", () => recipe(key)), reset());
    show(art(), note("咲递给你围裙。夏夜茶会要试做一种冷饮，你想做哪种？"),
      pair(button("冰红茶", () => taste("tea")), button("冰咖啡", () => taste("coffee"))));
  }

  function call() {
    const when = key => show(art(), tag(key === "evening" ? "今天 · 傍晚" : "明天 · 早上"),
      note("回电的时间是你自己选的。把你的决定告诉咲。"),
      choose(line(key), line(key).replace("ことにします", "ことになりました"),
        "自己主动决定，用「ことにします」。下一站会练习转告定下来的安排。", () => confirm(key), key === "evening"), reset());
    const schedule = () => show(art(), saki("{夕方|ゆうがた}か、{明日|あした}の{朝|あさ}なら{暇|ひま}ですよ。", "傍晚或明早我有空。"),
      note("选个时间和咲确认" + drinkName(visits) + "的数量。"),
      pair(button("今天傍晚", () => when("evening")), button("明天早上", () => when("tomorrow"))));
    const reading = () => show(art(), note("把两张便签念给澪听。「仕事中」和「一日中」的「中」依次怎么读？"),
      pair(button("じゅう → ちゅう", () => retry("工作正在进行，读「しごとちゅう」。一整天强调时间范围。")),
        button("ちゅう → じゅう", schedule)));
    show(art(), note("茶会前一天。你给咲打电话，听听她现在能不能细聊。"),
      listening("{今|いま}は{仕事中|しごとちゅう}です。{今日|きょう}は{一日中|いちにちじゅう}、{店|みせ}にいます。", "现在正在工作，今天一整天都在店里。", "咲接电话"),
      pair(button("正在工作，全天在店里", reading), button("全天休息，已经回家", () => retry("「仕事中」是正在工作。「一日中」说明在店里待多久。"))));
  }

  function team() {
    const report = key => show(art(key), tag(key === "photo" ? "分工表 · 你负责拍照" : "分工表 · 你负责钢琴"),
      note("咲把你选的工作写进分工表了。告诉澪，你们最终定下了什么。"),
      choose(line(key), line(key).replace("ことになりました", "ことができます"),
        "「できます」只说明你能做这件事。「ことになりました」才是转告分工。", () => confirm(key)), reset());
    const volunteer = key => {
      const verb = key === "photo" ? "{写真|しゃしん}を{撮|と}る" : "ピアノを{弾|ひ}く";
      show(art(key), note("先确认一下，在这里可以" + (key === "photo" ? "拍照" : "弹钢琴") + "吗？"),
        choose("ここで" + verb + "ことができますか。", "ここで" + verb + "ことにしますか。",
          "问现场条件是否允许，用「ことができますか」。", () => report(key), true), reset());
    };
    const decide = () => show(art(), saki("どちらがいいですか。", "你喜欢哪一个？"),
      note("学校同意提供钢琴，也允许拍照。你想认领哪件事？"),
      pair(button("拍活动照片", () => volunteer("photo")), button("弹钢琴", () => volunteer("piano"))));
    const time = visits.u051 === "tomorrow" ? "今天早上已回电" : visits.u051 ? "昨天傍晚已回电" : "茶会当天";
    show(art(), tag(time + " · 咲送来分工表"),
      note(drinkName(visits) + "的数量确认好了。筹备组已经把今晚的茶会定在学校，转告澪这个安排。"),
      choose("{今夜|こんや}は{学校|がっこう}でお{茶|ちゃ}を{飲|の}むことになりました。", "{今夜|こんや}は{学校|がっこう}でお{茶|ちゃ}を{飲|の}むことにします。",
        "对比上一通电话，这次是转告筹备组的安排，用「ことになりました」。", decide, true));
  }

  function bridge() {
    const invite = key => show(art(), note(key === "portrait" ? "大家站好啦。招呼澪也来合影。" : "指指身后的礼堂，邀请澪回去一起弹一曲。"),
      choose(line(key), key === "portrait" ? "{橋|はし}の{上|うえ}でみんなで{写真|しゃしん}を{撮|と}ったよ。" : "いっしょにピアノを{弾|ひ}いたよ。",
        "「撮った」「弾いた」在说过去。邀请朋友用「撮ろう」「弾こう」。", () => confirm(key), key === "portrait"), reset());
    const chooseEnding = () => show(art(), cue("みんなが{橋|はし}の{上|うえ}に{集|あつ}まっているよ。", "大家都聚到桥上了。"),
      note("这次，由你主动发出邀请。想把哪一刻带回公寓？"),
      pair(button("桥上合影", () => invite("portrait")), button("回礼堂合奏", () => invite("duet"))));
    const talk = () => show(art(), note("澪问起你小时候的事。说自己那时每天都被妈妈要求练琴。"),
      choose("{母|はは}に{毎日|まいにち}{練習|れんしゅう}させられたよ。", "{母|はは}と{毎日|まいにち}{練習|れんしゅう}したよ。",
        "「母と」表示和妈妈一起。被妈妈要求做某事，用「母に〜させられた」。", chooseEnding, true));
    const intro = visits.u052 === "photo" ? "拍完茶会的照片，你把相机挂在肩上。" : visits.u052 ? "你刚弹完最后一曲，把琴凳让给了邻居。" : "学校的茶会快结束了。";
    show(art(), note(intro + "你和澪走上青叶桥，身后的礼堂传来琴声。"),
      listening("ピアノの{音|おと}、きれいだね。", "钢琴声真好听啊。", "澪的感叹"),
      pair(button("钢琴声很好听", talk), button("桥上的风景很美", () => retry("听「ピアノの音」，澪说的是刚才听到的声音。"))));
  }

  const begin = { u048: rain, u049: door, u050: tasting, u051: call, u052: team, u053: bridge }[id];
  return begin;
}

export function summerReply(id, choice) {
  if (id === "u050") return saki("ちょうどいいですね！", "甜度刚刚好！");
  if (id === "u053") return choice === "portrait"
    ? cue("いいね！　みんな、こっちを{見|み}て！", "好呀！大家看这边！")
    : cue("うん、いっしょに{弾|ひ}こう！", "嗯，一起弹吧！");
  return null;
}
